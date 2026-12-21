
const express = require("express");
const router = express.Router();

const {
    placeOrder,
    cancelOrder
} = require("../controllers/orderController");

const protect = require("../middleware/authMiddleware");

// All order routes require authentication
router.use(protect);

// Place an order
router.post("/:businessId", placeOrder);

// Cancel customer's own order
router.patch("/:orderId/cancel", cancelOrder);

module.exports = router;
