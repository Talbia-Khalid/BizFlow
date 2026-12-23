
const mongoose = require("mongoose");
const crypto = require("crypto");

const Order = require("../models/Order");
const Product = require("../models/Product");
const Business = require("../models/Business");
const User = require("../models/User");
const Notification = require("../models/Notification");

const sendEmail = require("../services/emailService");
const { createInvoiceFromOrder } = require("../services/invoiceService");
const generateInvoicePDF = require("../services/pdfInvoiceService");

// ============================================
// UPDATE ORDER STATUS
// ============================================

const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { status: newStatus } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        const allowedTransitions = {
            pending: ["confirmed"],
            confirmed: ["processing"],
            processing: ["ready"],
            ready: ["shipped"],
            shipped: ["delivered"],
            delivered: [],
            cancelled: []
        };

        if (
            typeof newStatus !== "string" ||
            !Object.prototype.hasOwnProperty.call(
                allowedTransitions,
                newStatus
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status."
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const business = await Business.findById(order.business)
            .select("name owner");

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found."
            });
        }

        const isSuperAdmin = req.user.role === "super_admin";

        const isOwner =
            req.user.role === "business_owner" &&
            String(business.owner) === String(req.user._id);

        const isAssignedManager =
            req.user.role === "manager" &&
            String(req.user.business) === String(business._id);

        if (!isSuperAdmin && !isOwner && !isAssignedManager) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this order."
            });
        }

        if (!allowedTransitions[order.status].includes(newStatus)) {
            return res.status(400).json({
                success: false,
                message: `Order cannot move from '${order.status}' to '${newStatus}'.`
            });
        }

        const updatedOrder = await Order.findOneAndUpdate(
            {
                _id: order._id,
                status: order.status
            },
            {
                $set: {
                    status: newStatus
                }
            },
            {
                new: true,
                runValidators: true
            }
        )
            .populate("customer", "name email phone")
            .populate("business", "name");

        if (!updatedOrder) {
            return res.status(409).json({
                success: false,
                message: "Order status changed. Please refresh and try again."
            });
        }

        return res.status(200).json({
            success: true,
            message: `Order status updated to ${newStatus}.`,
            order: updatedOrder
        });

    } catch (error) {
        console.error("Update order status error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update order status."
        });
    }
};


// ============================================
// PLACE ORDER
// ============================================

const placeOrder = async (req, res) => {
    let reducedItems = [];
    let createdOrder = null;
    let business = null;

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
        business = await Business.findOne({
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
        subtotal = Number(subtotal.toFixed(2));
        const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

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

            reducedItems.push(item);
        }

        // 12. Create order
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

    } catch (error) {
        console.error("Place order error:", error);

        // Roll back stock only if order creation failed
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

    // Order is successfully saved.
    // Invoice/email/notification failures must not delete the order or restore stock.

    // 13. Generate invoice and PDF
    let generatedInvoice = null;
    let invoiceGenerated = false;
    let invoicePdfBuffer = null;

    try {
        generatedInvoice = await createInvoiceFromOrder(createdOrder);
        invoiceGenerated = true;

        invoicePdfBuffer = await generateInvoicePDF(
            generatedInvoice,
            business
        );

        console.log(
            `Invoice PDF generated: ${generatedInvoice.invoiceNumber}`
        );

    } catch (invoiceError) {
        console.error(
            "Automatic invoice/PDF generation failed:",
            invoiceError.message
        );
    }

    // Prepare PDF attachment
    const invoiceAttachments = invoicePdfBuffer && generatedInvoice
        ? [
            {
                filename: `${generatedInvoice.invoiceNumber}.pdf`,
                content: invoicePdfBuffer,
                contentType: "application/pdf"
            }
        ]
        : [];

    // 14. Send customer confirmation email with invoice PDF
    let customerEmailSent = false;
    let businessEmailSent = false;

    try {
        await sendEmail({
            to: createdOrder.customerEmail,
            subject: `Order Confirmed - ${createdOrder.orderNumber}`,
            html: `
                <h2>Thank you for your order!</h2>
                <p>Hello ${createdOrder.customerName},</p>
                <p>Your order has been successfully placed.</p>
                <p><strong>Order Number:</strong> ${createdOrder.orderNumber}</p>
                <p><strong>Business:</strong> ${business.name}</p>
                <p><strong>Invoice Number:</strong> ${
                    generatedInvoice?.invoiceNumber || "Pending"
                }</p>
                <p><strong>Total Amount:</strong> Rs. ${createdOrder.totalAmount}</p>
                <p><strong>Payment Method:</strong> ${createdOrder.paymentMethod}</p>
                <p>Your invoice is attached as a PDF ${
                    invoicePdfBuffer
                        ? "for your records."
                        : "could not be generated. Please contact the business."
                }</p>
                <p>You can cancel this order within 42 hours of placement,
                provided it has not been shipped or delivered.</p>
                <p>Thank you for choosing BizFlow!</p>
            `,
            attachments: invoiceAttachments
        });

        customerEmailSent = true;

    } catch (emailError) {
        console.error("Customer order email failed:", emailError.message);
    }

    // 15. Notify business with invoice PDF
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
                subject: `New Order Received - ${createdOrder.orderNumber}`,
                html: `
                    <h2>You received a new order!</h2>
                    <p><strong>Order Number:</strong> ${createdOrder.orderNumber}</p>
                    <p><strong>Invoice Number:</strong> ${
                        generatedInvoice?.invoiceNumber || "Pending"
                    }</p>
                    <p><strong>Customer:</strong> ${createdOrder.customerName}</p>
                    <p><strong>Customer Email:</strong> ${createdOrder.customerEmail}</p>
                    <p><strong>Customer Phone:</strong> ${createdOrder.customerPhone || "Not provided"}</p>
                    <p><strong>Delivery Address:</strong> ${createdOrder.deliveryAddress}</p>
                    <p><strong>Total Amount:</strong> Rs. ${createdOrder.totalAmount}</p>
                    <p>The invoice PDF is attached for your records.</p>
                    <p>Please log in to BizFlow to manage this order.</p>
                `,
                attachments: invoiceAttachments
            });

            businessEmailSent = true;

        } else {
            console.error(
                "No notification email configured for this business."
            );
        }

    } catch (emailError) {
        console.error("Business order email failed:", emailError.message);
    }

    // 16. Create in-app notification for business owner
    let inAppNotificationCreated = false;

    try {
        if (business.owner) {
            await Notification.create({
                recipient: business.owner,
                business: business._id,
                order: createdOrder._id,
                type: "new_order",
                title: "New Order Received",
                message: `You received a new order ${createdOrder.orderNumber} worth Rs. ${createdOrder.totalAmount}.`
            });

            inAppNotificationCreated = true;
        }
    } catch (notificationError) {
        console.error(
            "New order in-app notification failed:",
            notificationError.message
        );
    }

    // 17. Successful response
    return res.status(201).json({
        success: true,
        message: "Order placed successfully.",

        invoice: {
            generated: invoiceGenerated,
            invoiceId: generatedInvoice?._id || null,
            invoiceNumber: generatedInvoice?.invoiceNumber || null,
            pdfAttached: invoiceAttachments.length > 0
        },

        notifications: {
            customerEmailSent,
            businessEmailSent,
            inAppNotificationCreated
        },

        order: createdOrder
    });
};


// ============================================
// GET BUSINESS ORDERS
// ============================================

const getBusinessOrders = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { search = "", status = "", page = 1, limit = 10 } = req.query;

        if (!mongoose.Types.ObjectId.isValid(businessId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid business ID."
            });
        }

        // Verify business ownership and approval
        const business = await Business.findOne({
            _id: businessId,
            owner: req.user._id,
            status: "approved",
            isActive: true
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Approved business not found."
            });
        }

        const filter = {
            business: business._id
        };

        // Search by order number or customer information
        if (search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchRegex = new RegExp(escapedSearch, "i");

            filter.$or = [
                { orderNumber: searchRegex },
                { customerName: searchRegex },
                { customerEmail: searchRegex },
                { customerPhone: searchRegex }
            ];
        }

        // Filter by order status
        if (status && status !== "all") {
            const allowedStatuses = [
                "pending",
                "confirmed",
                "processing",
                "ready",
                "shipped",
                "delivered",
                "cancelled"
            ];

            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid order status."
                });
            }

            filter.status = status;
        }

        const currentPage = Math.max(1, Number(page) || 1);
        const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

        const totalOrders = await Order.countDocuments(filter);

        const orders = await Order.find(filter)
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * pageLimit)
            .limit(pageLimit)
            .lean();

        return res.status(200).json({
            success: true,
            business: {
                id: business._id,
                name: business.name
            },
            orders,
            pagination: {
                currentPage,
                totalPages: Math.ceil(totalOrders / pageLimit),
                totalOrders,
                limit: pageLimit
            }
        });

    } catch (error) {
        console.error("Get business orders error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch business orders."
        });
    }
};


// ============================================
// CANCEL ORDER
// ============================================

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
                message: "Only customer accounts can cancel orders."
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
                    <p><strong>Total Amount:</strong> Rs. ${order.totalAmount}</p>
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

        // 8. Create in-app notification for business owner
        let businessInAppNotificationCreated = false;

        try {
            const orderBusiness = await Business.findById(order.business)
                .select("owner");

            if (orderBusiness?.owner) {
                await Notification.create({
                    recipient: orderBusiness.owner,
                    business: order.business,
                    order: cancelledOrder._id,
                    type: "order_cancelled",
                    title: "Order Cancelled",
                    message: `Order ${order.orderNumber} worth Rs. ${order.totalAmount} has been cancelled by the customer.`
                });

                businessInAppNotificationCreated = true;
            }
        } catch (notificationError) {
            console.error(
                "Order cancellation notification failed:",
                notificationError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully.",
            customerEmailSent,
            businessInAppNotificationCreated,
            order: cancelledOrder
        });

    } catch (error) {
        console.error("Cancel order error:", error);

        // Reverse stock already restored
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

        // Restore previous order status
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


// ============================================
// EXPORT CONTROLLERS
// ============================================

module.exports = {
    placeOrder,
    cancelOrder,
    getBusinessOrders,
    updateOrderStatus
};
