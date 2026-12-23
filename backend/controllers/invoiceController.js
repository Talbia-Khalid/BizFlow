
const mongoose = require("mongoose");

const Invoice = require("../models/Invoice");
const Order = require("../models/Order");
const Business = require("../models/Business");

// Generate unique invoice number
const generateInvoiceNumber = () => {
    const timestamp = Date.now();
    const random = Math.floor(1000 + Math.random() * 9000);

    return `INV-${timestamp}-${random}`;
};


// VERIFY BUSINESS OWNERSHIP
const verifyBusinessOwner = async (businessId, userId) => {
    if (!mongoose.Types.ObjectId.isValid(businessId)) {
        return null;
    }

    return Business.findOne({
        _id: businessId,
        owner: userId,
        isActive: true
    });
};


// CREATE MANUAL INVOICE
const createManualInvoice = async (req, res) => {
    try {
        const { businessId } = req.params;

        const {
            customerName,
            customerEmail,
            customerPhone,
            billingAddress,
            items,
            discountAmount = 0,
            taxAmount = 0,
            dueDate,
            notes
        } = req.body;

        const business = await verifyBusinessOwner(
            businessId,
            req.user._id
        );

        if (!business) {
            return res.status(403).json({
                success: false,
                message: "Business not found or you are not authorized."
            });
        }

        if (
            !customerName ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Customer name and invoice items are required."
            });
        }

        const discount = Number(discountAmount);
        const tax = Number(taxAmount);

        if (
            !Number.isFinite(discount) ||
            !Number.isFinite(tax) ||
            discount < 0 ||
            tax < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid discount or tax amount."
            });
        }

        // Calculate invoice items using validated values
        let subtotal = 0;
        const invoiceItems = [];

        for (const item of items) {
            const quantity = Number(item.quantity);
            const unitPrice = Number(item.unitPrice);

            if (
                !item.productName ||
                !Number.isFinite(quantity) ||
                !Number.isFinite(unitPrice) ||
                quantity <= 0 ||
                unitPrice < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Each item needs a name, valid quantity and valid unit price."
                });
            }

            const itemSubtotal = Number(
                (quantity * unitPrice).toFixed(2)
            );

            subtotal += itemSubtotal;

            invoiceItems.push({
                product: item.product || null,
                itemType: item.itemType || "product",
                productName: item.productName.trim(),
                sku: item.sku || "",
                quantity,
                unitPrice,
                subtotal: itemSubtotal
            });
        }

        subtotal = Number(subtotal.toFixed(2));

        if (discount > subtotal) {
            return res.status(400).json({
                success: false,
                message: "Discount cannot exceed the subtotal."
            });
        }

        const totalAmount = Number(
            (subtotal - discount + tax).toFixed(2)
        );

        const invoice = await Invoice.create({
            invoiceNumber: generateInvoiceNumber(),
            business: business._id,
            source: "manual",

            customerName: customerName.trim(),
            customerEmail: customerEmail || "",
            customerPhone: customerPhone || "",
            billingAddress: billingAddress || "",

            items: invoiceItems,

            subtotal,
            discountAmount: discount,
            taxAmount: tax,
            deliveryFee: 0,

            totalAmount,
            amountPaid: 0,
            balanceDue: totalAmount,

            status: totalAmount === 0 ? "paid" : "unpaid",

            dueDate: dueDate || null,
            notes: notes || "",
            createdBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Manual invoice created successfully.",
            invoice
        });

    } catch (error) {
        console.error("Create Manual Invoice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while creating invoice."
        });
    }
};


// GENERATE INVOICE FROM ORDER
const generateOrderInvoice = async (req, res) => {
    try {
        const { businessId, orderId } = req.params;

        const business = await verifyBusinessOwner(
            businessId,
            req.user._id
        );

        if (!business) {
            return res.status(403).json({
                success: false,
                message: "Business not found or you are not authorized."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        const order = await Order.findOne({
            _id: orderId,
            business: business._id
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        if (order.status === "cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cannot generate an invoice for a cancelled order."
            });
        }

        const existingInvoice = await Invoice.findOne({
            order: order._id
        });

        if (existingInvoice) {
            return res.status(409).json({
                success: false,
                message: "An invoice already exists for this order.",
                invoice: existingInvoice
            });
        }

        const invoiceItems = order.items.map(item => ({
            product: item.product,
            itemType: "product",
            productName: item.productName,
            sku: item.sku,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal
        }));

        const invoice = await Invoice.create({
            invoiceNumber: generateInvoiceNumber(),

            business: business._id,
            source: "order",

            order: order._id,
            orderNumber: order.orderNumber,

            customer: order.customer,
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            billingAddress: order.deliveryAddress,

            items: invoiceItems,

            subtotal: order.subtotal,
            discountAmount: 0,
            taxAmount: 0,
            deliveryFee: order.deliveryFee,

            totalAmount: order.totalAmount,
            amountPaid: order.paymentStatus === "paid"
                ? order.totalAmount
                : 0,

            balanceDue: order.paymentStatus === "paid"
                ? 0
                : order.totalAmount,

            status: order.paymentStatus === "paid"
                ? "paid"
                : "unpaid",

            createdBy: null
        });

        return res.status(201).json({
            success: true,
            message: "Order invoice generated successfully.",
            invoice
        });

    } catch (error) {
        // Handle concurrent duplicate invoice creation
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An invoice already exists for this order."
            });
        }

        console.error("Generate Order Invoice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while generating order invoice."
        });
    }
};


// GET ALL BUSINESS INVOICES
const getBusinessInvoices = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { status, source, search } = req.query;

        const business = await verifyBusinessOwner(
            businessId,
            req.user._id
        );

        if (!business) {
            return res.status(403).json({
                success: false,
                message: "Business not found or you are not authorized."
            });
        }

        const filter = {
            business: business._id
        };

        if (status) {
            filter.status = status;
        }

        if (source) {
            filter.source = source;
        }

        if (search) {
            filter.$or = [
                { invoiceNumber: { $regex: search, $options: "i" } },
                { customerName: { $regex: search, $options: "i" } },
                { orderNumber: { $regex: search, $options: "i" } }
            ];
        }

        const invoices = await Invoice.find(filter)
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: invoices.length,
            invoices
        });

    } catch (error) {
        console.error("Get Business Invoices Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching invoices."
        });
    }
};


// GET SINGLE INVOICE
const getInvoiceById = async (req, res) => {
    try {
        const { businessId, invoiceId } = req.params;

        const business = await verifyBusinessOwner(
            businessId,
            req.user._id
        );

        if (!business) {
            return res.status(403).json({
                success: false,
                message: "Business not found or you are not authorized."
            });
        }

        if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid invoice ID."
            });
        }

        const invoice = await Invoice.findOne({
            _id: invoiceId,
            business: business._id
        }).populate("order", "orderNumber status paymentStatus");

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found."
            });
        }

        return res.status(200).json({
            success: true,
            invoice
        });

    } catch (error) {
        console.error("Get Invoice Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while fetching invoice."
        });
    }
};

// DOWNLOAD INVOICE PDF
const downloadInvoicePDF = async (req, res) => {
    try {
        const { businessId, invoiceId } = req.params;

        const business = await verifyBusinessOwner(
            businessId,
            req.user._id
        );

        if (!business) {
            return res.status(403).json({
                success: false,
                message: "Business not found or you are not authorized."
            });
        }

        const invoice = await Invoice.findOne({
            _id: invoiceId,
            business: business._id
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found."
            });
        }

        const generateInvoicePDF = require("../services/pdfInvoiceService");

        const pdfBuffer = await generateInvoicePDF(invoice, business);

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${invoice.invoiceNumber}.pdf"`
        );
        res.setHeader("Content-Length", pdfBuffer.length);

        return res.send(pdfBuffer);

    } catch (error) {
        console.error("Download Invoice PDF Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to generate invoice PDF."
        });
    }
};
module.exports = {
    createManualInvoice,
    generateOrderInvoice,
    getBusinessInvoices,
    getInvoiceById,
    downloadInvoicePDF
};