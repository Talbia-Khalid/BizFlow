const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
} = require("../controllers/notificationController");

// All notification routes require authentication
router.use(protect);

// Only business owners can access these routes
router.use(authorizeRoles("business_owner"));

// Get all notifications
router.get("/", getNotifications);

// Mark all notifications as read
router.patch("/read-all", markAllNotificationsAsRead);

// Mark one notification as read
router.patch("/:notificationId/read", markNotificationAsRead);

module.exports = router;