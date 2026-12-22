
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getBusinessDashboard
} = require("../controllers/businessDashboardController");

// All dashboard routes require an authenticated business owner
router.use(protect);
router.use(authorizeRoles("business_owner"));

// Get dashboard statistics for a specific business
router.get("/:businessId", getBusinessDashboard);

module.exports = router;
