
const express = require("express");
const router = express.Router();

const {
    placeOrder,
    cancelOrder,
    getBusinessOrders,
    updateOrderStatus
} = require("../controllers/orderController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// All order routes require authentication
router.use(protect);

// Business Owner: Get business orders
router.get(
    "/:businessId",
    authorizeRoles("business_owner"),
    getBusinessOrders
);

// Customer: Place an order
router.post("/:businessId", placeOrder);

// Business Owner: Update order status
router.patch("/:orderId/status", updateOrderStatus);

// Customer: Cancel their own order
router.patch("/:orderId/cancel", cancelOrder);

module.exports = router;
