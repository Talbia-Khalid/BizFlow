const express = require("express");
console.log("SUPER ADMIN ROUTES FILE LOADED");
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
    archiveBusiness
} = require("../controllers/superAdminController");

// All routes require Super Admin authentication
router.use(protect, superAdmin);

// Business management
router.get("/businesses", getAllBusinesses);
router.get("/businesses/:businessId", getBusinessDetails);

router.patch("/businesses/:businessId/approve", approveBusiness);
router.patch("/businesses/:businessId/reject", rejectBusiness);
router.patch("/businesses/:businessId/suspend", suspendBusiness);
router.patch("/businesses/:businessId/restore", restoreBusiness);
router.patch("/businesses/:businessId/archive", archiveBusiness);

module.exports = router;
