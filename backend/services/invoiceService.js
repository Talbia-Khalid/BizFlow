
const crypto = require("crypto");

const Invoice = require("../models/Invoice");

// Generate a unique invoice number
const generateInvoiceNumber = () => {
    return `INV-${Date.now()}-${crypto.randomBytes(2)
        .toString("hex")
        .toUpperCase()}`;
};

// Automatically generate an invoice from an order
const createInvoiceFromOrder = async (order) => {
    if (!order) {
        throw new Error("Order is required to generate an invoice.");
    }

    // Check whether an invoice already exists for this order
    const existingInvoice = await Invoice.findOne({
        order: order._id
    });

    if (existingInvoice) {
        return existingInvoice;
    }

    // Only create invoices for valid, non-cancelled orders
    if (order.status === "cancelled") {
        throw new Error("Cannot generate an invoice for a cancelled order.");
    }

    // Copy actual payment information from the order
    const amountPaid =
        order.paymentStatus === "paid" ? order.totalAmount : 0;

    const balanceDue = Math.max(
        0,
        Number((order.totalAmount - amountPaid).toFixed(2))
    );

    const invoice = await Invoice.create({
        invoiceNumber: generateInvoiceNumber(),

        business: order.business,

        source: "order",

        order: order._id,
        orderNumber: order.orderNumber,

        customer: order.customer,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerPhone: order.customerPhone || "",

        billingAddress: order.deliveryAddress,

        items: order.items.map((item) => ({
            product: item.product,
            itemType: "product",
            productName: item.productName,
            sku: item.sku || "",
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal
        })),

        subtotal: order.subtotal,
        discountAmount: 0,
        taxAmount: 0,
        deliveryFee: order.deliveryFee || 0,

        totalAmount: order.totalAmount,

        amountPaid,
        balanceDue,

        status: balanceDue === 0 ? "paid" : "unpaid",

        invoiceDate: order.createdAt || new Date(),

        createdBy: null
    });

    return invoice;
};

module.exports = {
    createInvoiceFromOrder
};
