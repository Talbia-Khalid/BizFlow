
const express = require("express");
const router = express.Router();

const {
    createManualInvoice,
    generateOrderInvoice,
    getBusinessInvoices,
    getInvoiceById
} = require("../controllers/invoiceController");

const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

// All invoice routes require authentication and business owner access
router.use(protect);
router.use(roleMiddleware("business_owner"));

// Create a manual invoice
router.post("/:businessId/manual", createManualInvoice);

// Generate invoice from an existing order
router.post("/:businessId/orders/:orderId/generate-invoice", generateOrderInvoice);

// Get all invoices for a business
router.get("/:businessId", getBusinessInvoices);

// Get a single invoice
router.get("/:businessId/:invoiceId", getInvoiceById);

module.exports = router;
