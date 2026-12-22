const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const superAdmin = require("../middleware/superAdminMiddleware");

const {
    getAllBusinesses,
    getBusinessDetails,
    approveBusiness,
    rejectBusiness,
    suspendBusiness,
    restoreBusiness,
    archiveBusiness,
} = require("../controllers/superAdminController");

const {
    getDashboardStats,
    getSalesAnalytics,
    getTopBusinessesBySales,
    getMostOrderedProducts
} = require("../controllers/superAdminDashboardController");
// All routes require Super Admin authentication
router.use(protect, superAdmin);

// Business management
router.get("/businesses", getAllBusinesses);
router.get("/businesses/:businessId", getBusinessDetails);
// Super Admin Dashboard
router.get("/dashboard", getDashboardStats);
// Sales Analytics
router.get("/analytics/sales", getSalesAnalytics);
// Top Performing Businesses
router.get("/analytics/top-businesses", getTopBusinessesBySales);
// Most Ordered Products
router.get("/analytics/top-products", getMostOrderedProducts);

router.patch("/businesses/:businessId/approve", approveBusiness);
router.patch("/businesses/:businessId/reject", rejectBusiness);
router.patch("/businesses/:businessId/suspend", suspendBusiness);
router.patch("/businesses/:businessId/restore", restoreBusiness);
router.patch("/businesses/:businessId/archive", archiveBusiness);

module.exports = router;
