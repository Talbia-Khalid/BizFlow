const express = require("express");
const router = express.Router();

const {
    createManualInvoice,
    generateOrderInvoice,
    getBusinessInvoices,
    getInvoiceById,
    downloadInvoicePDF
} = require("../controllers/invoiceController");

const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

router.use(protect);
router.use(roleMiddleware("business_owner"));

router.post("/:businessId/manual", createManualInvoice);

router.post(
    "/:businessId/orders/:orderId/generate-invoice",
    generateOrderInvoice
);

router.get("/:businessId", getBusinessInvoices);

router.get("/:businessId/:invoiceId/pdf", downloadInvoicePDF);

router.get("/:businessId/:invoiceId", getInvoiceById);

module.exports = router;