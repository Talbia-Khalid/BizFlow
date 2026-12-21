const express = require("express");
const router = express.Router();
const {
    adjustStock,
    getInventoryHistory,
    getLowStockProducts
} = require("../controllers/inventoryController");



const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");


router.use(protect);
router.use(authorizeRoles("business_owner"));

// Stock In / Stock Out
router.post("/:businessId/:productId/adjust", adjustStock);

// Get inventory movement history
router.get("/:businessId/:productId/history", getInventoryHistory);

// Get low-stock products
router.get("/:businessId/low-stock", getLowStockProducts);

module.exports = router;
