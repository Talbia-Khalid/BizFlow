
const mongoose = require("mongoose");
const crypto = require("crypto");

const Order = require("../models/Order");
const Product = require("../models/Product");
const Business = require("../models/Business");
const User = require("../models/User");
const sendEmail = require("../services/emailService");

// PLACE ORDER
const placeOrder = async (req, res) => {
    let reducedItems = [];
    let createdOrder = null;

    try {
        // 1. Only customers can place orders
        if (req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customer accounts can place orders."
            });
        }

        // 2. Get trusted customer information
        const customer = await User.findById(req.user._id)
            .select("name email phone role isActive isDeleted");

        if (
            !customer ||
            !customer.isActive ||
            customer.isDeleted ||
            customer.role !== "customer"
        ) {
            return res.status(403).json({
                success: false,
                message: "Customer account is unavailable."
            });
        }

        // 3. Extract order information
        const { businessId } = req.params;

        const {
            items,
            deliveryAddress,
            paymentMethod
        } = req.body;

        if (
            !deliveryAddress ||
            typeof deliveryAddress !== "string" ||
            !deliveryAddress.trim() ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Delivery address and order items are required."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(businessId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid business ID."
            });
        }

        // 4. Verify business
        const business = await Business.findOne({
            _id: businessId,
            isActive: true
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found or inactive."
            });
        }

        // 5. Validate payment method
        const selectedPaymentMethod = paymentMethod || "cash_on_delivery";

        if (!["cash_on_delivery", "online"].includes(selectedPaymentMethod)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method."
            });
        }

        // 6. Validate product IDs and prevent duplicates
        const productIds = items.map((item) => item.productId);

        if (
            productIds.some((id) => !mongoose.Types.ObjectId.isValid(id)) ||
            new Set(productIds.map(String)).size !== productIds.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid or duplicate products in order."
            });
        }

        let subtotal = 0;
        const orderItems = [];

        // 7. Validate products and calculate prices from database
        for (const item of items) {
            if (
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Product quantities must be positive whole numbers."
                });
            }

            const product = await Product.findOne({
                _id: item.productId,
                business: business._id,
                isActive: true,
                isDeleted: false
            });

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "One or more products were not found."
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `${product.name} has insufficient stock. Available: ${product.stock}.`
                });
            }

            const itemSubtotal = product.price * item.quantity;

            subtotal += itemSubtotal;

            orderItems.push({
                product: product._id,
                productName: product.name,
                sku: product.sku,
                image: product.image?.url || "",
                quantity: item.quantity,
                unitPrice: product.price,
                subtotal: itemSubtotal
            });
        }

        // 8. Calculate order amount
        const deliveryFee = 0;
        const totalAmount = subtotal + deliveryFee;

        // 9. Generate order number
        const orderNumber = `BF-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

        // 10. Calculate cancellation deadline (42 hours)
        const now = new Date();

        const cancellationDeadline = new Date(
            now.getTime() + 42 * 60 * 60 * 1000
        );

        // 11. Reduce stock using atomic updates
        for (const item of orderItems) {
            const result = await Product.updateOne(
                {
                    _id: item.product,
                    business: business._id,
                    stock: { $gte: item.quantity },
                    isActive: true,
                    isDeleted: false
                },
                {
                    $inc: { stock: -item.quantity }
                }
            );

            if (result.modifiedCount !== 1) {
                throw new Error(
                    "STOCK_CHANGED: Stock changed while placing your order. Please try again."
                );
            }

            // Track only successfully reduced products
            reducedItems.push(item);
        }

        // 12. Create order using trusted customer information
        createdOrder = await Order.create({
            orderNumber,
            business: business._id,
            customer: customer._id,
            customerName: customer.name,
            customerEmail: customer.email,
            customerPhone: customer.phone || "",
            items: orderItems,
            subtotal,
            deliveryFee,
            totalAmount,
            deliveryAddress: deliveryAddress.trim(),
            paymentMethod: selectedPaymentMethod,
            cancellationDeadline
        });

        // 13. Send customer confirmation email
        // Email failure must not undo a successfully placed order.
        let customerEmailSent = false;
        let businessEmailSent = false;

        try {
            await sendEmail({
                to: customer.email,
                subject: `Order Confirmed - ${orderNumber}`,
                html: `
                    <h2>Thank you for your order!</h2>
                    <p>Hello ${customer.name},</p>
                    <p>Your order has been successfully placed.</p>
                    <p><strong>Order Number:</strong> ${orderNumber}</p>
                    <p><strong>Business:</strong> ${business.name}</p>
                    <p><strong>Total Amount:</strong> ${totalAmount}</p>
                    <p><strong>Payment Method:</strong> ${selectedPaymentMethod}</p>
                    <p>You can cancel this order within 42 hours of placement,
                    provided it has not been shipped or delivered.</p>
                    <p>Thank you for choosing BizFlow!</p>
                `
            });

            customerEmailSent = true;
        } catch (emailError) {
            console.error("Customer order email failed:", emailError.message);
        }

        // 14. Notify only the business receiving this order
        try {
            let businessEmail = business.email;

            if (!businessEmail && business.owner) {
                const owner = await User.findById(business.owner)
                    .select("email");

                businessEmail = owner?.email;
            }

            if (businessEmail) {
                await sendEmail({
                    to: businessEmail,
                    subject: `New Order Received - ${orderNumber}`,
                    html: `
                        <h2>You received a new order!</h2>
                        <p><strong>Order Number:</strong> ${orderNumber}</p>
                        <p><strong>Customer:</strong> ${customer.name}</p>
                        <p><strong>Customer Email:</strong> ${customer.email}</p>
                        <p><strong>Customer Phone:</strong> ${customer.phone || "Not provided"}</p>
                        <p><strong>Delivery Address:</strong> ${deliveryAddress}</p>
                        <p><strong>Total Amount:</strong> ${totalAmount}</p>
                        <p>Please log in to BizFlow to manage this order.</p>
                    `
                });

                businessEmailSent = true;
            } else {
                console.error("No notification email configured for this business.");
            }
        } catch (emailError) {
            console.error("Business order email failed:", emailError.message);
        }

        // 15. Successful response
        return res.status(201).json({
            success: true,
            message: "Order placed successfully.",
            notifications: {
                customerEmailSent,
                businessEmailSent
            },
            order: createdOrder
        });

    } catch (error) {
        console.error("Place order error:", error);

        // 16. Roll back stock if order creation or stock reduction fails
        for (const item of reducedItems) {
            try {
                await Product.updateOne(
                    {
                        _id: item.product,
                        business: req.params.businessId
                    },
                    {
                        $inc: { stock: item.quantity }
                    }
                );
            } catch (rollbackError) {
                console.error(
                    "Stock rollback failed:",
                    rollbackError.message
                );
            }
        }

        // Remove partially created order if necessary
        if (createdOrder) {
            try {
                await Order.deleteOne({ _id: createdOrder._id });
            } catch (deleteError) {
                console.error(
                    "Order cleanup failed:",
                    deleteError.message
                );
            }
        }

        if (error.message.startsWith("STOCK_CHANGED:")) {
            return res.status(409).json({
                success: false,
                message: error.message.replace("STOCK_CHANGED: ", "")
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to place order."
        });
    }
};


// CANCEL ORDER

const cancelOrder = async (req, res) => {
    let order = null;
    let previousStatus = null;
    let restoredItems = [];
    let cancellationApplied = false;

    try {
        // 1. Only customers can cancel orders
        if (req.user.role !== "customer") {
            return res.status(403).json({
                success: false,
                message: "Only customers can cancel orders."
            });
        }

        const { orderId } = req.params;
        const { cancellationReason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        // 2. Find the customer's own order
        order = await Order.findOne({
            _id: orderId,
            customer: req.user._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        // 3. Check cancellation deadline
        const now = new Date();

        if (now > order.cancellationDeadline) {
            return res.status(400).json({
                success: false,
                message: "The 42-hour cancellation period has expired."
            });
        }

        // 4. Check order status
        const allowedStatuses = [
            "pending",
            "confirmed",
            "processing"
        ];

        if (!allowedStatuses.includes(order.status)) {
            return res.status(400).json({
                success: false,
                message: `Orders with status '${order.status}' cannot be cancelled.`
            });
        }

        previousStatus = order.status;

        // 5. Atomically mark the order as cancelled
        const cancelledAt = new Date();

        const cancelledOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                customer: req.user._id,
                status: { $in: allowedStatuses },
                cancellationDeadline: { $gte: cancelledAt }
            },
            {
                $set: {
                    status: "cancelled",
                    cancelledAt,
                    cancellationReason:
                        typeof cancellationReason === "string"
                            ? cancellationReason.trim()
                            : ""
                }
            },
            { new: true }
        );

        if (!cancelledOrder) {
            return res.status(409).json({
                success: false,
                message: "Order status changed or the cancellation period expired."
            });
        }

        cancellationApplied = true;

        // 6. Restore stock
        for (const item of order.items) {
            const result = await Product.updateOne(
                {
                    _id: item.product,
                    business: order.business
                },
                {
                    $inc: { stock: item.quantity }
                }
            );

            if (result.modifiedCount !== 1) {
                throw new Error("STOCK_RESTORE_FAILED");
            }

            restoredItems.push(item);
        }

        // 7. Send cancellation confirmation email
        let customerEmailSent = false;

        try {
            await sendEmail({
                to: order.customerEmail,
                subject: `Order Cancelled - ${order.orderNumber}`,
                html: `
                    <h2>Your order has been cancelled</h2>
                    <p>Hello ${order.customerName},</p>
                    <p>Your order has been successfully cancelled.</p>
                    <p><strong>Order Number:</strong> ${order.orderNumber}</p>
                    <p><strong>Total Amount:</strong> ${order.totalAmount}</p>
                    <p><strong>Reason:</strong> ${
                        typeof cancellationReason === "string"
                            ? cancellationReason.trim() || "Not provided"
                            : "Not provided"
                    }</p>
                    <p>Thank you for using BizFlow.</p>
                `
            });

            customerEmailSent = true;

        } catch (emailError) {
            console.error(
                "Cancellation email failed:",
                emailError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully.",
            customerEmailSent,
            order: cancelledOrder
        });

    } catch (error) {
        console.error("Cancel order error:", error);

        // 8. Reverse stock already restored
        for (const item of restoredItems) {
            try {
                await Product.updateOne(
                    {
                        _id: item.product,
                        business: order.business,
                        stock: { $gte: item.quantity }
                    },
                    {
                        $inc: { stock: -item.quantity }
                    }
                );
            } catch (rollbackError) {
                console.error(
                    "Stock rollback failed:",
                    rollbackError.message
                );
            }
        }

        // 9. Restore previous order status
        if (cancellationApplied && order) {
            try {
                await Order.updateOne(
                    {
                        _id: order._id,
                        status: "cancelled"
                    },
                    {
                        $set: {
                            status: previousStatus,
                            cancelledAt: null,
                            cancellationReason: ""
                        }
                    }
                );
            } catch (statusError) {
                console.error(
                    "Order status recovery failed:",
                    statusError.message
                );
            }
        }

        return res.status(500).json({
            success: false,
            message: "Failed to cancel order. Please contact support if the order status has changed."
        });
    }
};


module.exports = { placeOrder, cancelOrder };
