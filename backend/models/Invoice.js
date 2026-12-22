
const mongoose = require("mongoose");

// INVOICE ITEM SNAPSHOT
const invoiceItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            default: null
        },

        itemType: {
            type: String,
            enum: ["product", "service"],
            default: "product"
        },

        productName: {
            type: String,
            required: true,
            trim: true
        },

        sku: {
            type: String,
            default: ""
        },

        quantity: {
            type: Number,
            required: true,
            min: 0.01
        },

        unitPrice: {
            type: Number,
            required: true,
            min: 0
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { _id: false }
);


// INVOICE MODEL
const invoiceSchema = new mongoose.Schema(
    {
        // Unique invoice number within a business
        invoiceNumber: {
            type: String,
            required: true,
            trim: true
        },

        // Business that owns this invoice
        business: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            required: true
        },

        // Invoice source
        source: {
            type: String,
            enum: ["order", "manual"],
            required: true
        },

        // Original order (only for automatic invoices)
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            default: null
        },

        orderNumber: {
            type: String,
            default: ""
        },

        // Customer information snapshot
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        customerName: {
            type: String,
            required: true,
            trim: true
        },

        customerEmail: {
            type: String,
            default: ""
        },

        customerPhone: {
            type: String,
            default: ""
        },

        billingAddress: {
            type: String,
            default: ""
        },

        // Invoice items
        items: {
            type: [invoiceItemSchema],
            required: true,
            validate: {
                validator: (items) => items.length > 0,
                message: "An invoice must contain at least one item."
            }
        },

        // Financial calculations
        subtotal: {
            type: Number,
            required: true,
            min: 0
        },

        discountAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        taxAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        deliveryFee: {
            type: Number,
            default: 0,
            min: 0
        },

        totalAmount: {
            type: Number,
            required: true,
            min: 0
        },

        amountPaid: {
            type: Number,
            default: 0,
            min: 0
        },

        balanceDue: {
            type: Number,
            required: true,
            min: 0
        },

        // Invoice payment status
        status: {
            type: String,
            enum: [
                "unpaid",
                "partially_paid",
                "paid",
                "overdue",
                "cancelled"
            ],
            default: "unpaid"
        },

        invoiceDate: {
            type: Date,
            default: Date.now
        },

        dueDate: {
            type: Date,
            default: null
        },

        notes: {
            type: String,
            default: ""
        },

        // User who created the invoice
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        }
    },
    { timestamps: true }
);


// One invoice number per business
invoiceSchema.index(
    { business: 1, invoiceNumber: 1 },
    { unique: true }
);

// Prevent duplicate invoices for the same order
invoiceSchema.index(
    { order: 1 },
    {
        unique: true,
        partialFilterExpression: {
            order: { $type: "objectId" }
        }
    }
);

// Useful indexes for billing queries
invoiceSchema.index({ business: 1, status: 1 });
invoiceSchema.index({ business: 1, invoiceDate: -1 });
invoiceSchema.index({ business: 1, customer: 1 });

module.exports = mongoose.model("Invoice", invoiceSchema);
