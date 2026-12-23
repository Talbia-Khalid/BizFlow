
const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// ============================================
// GET BUSINESS OWNER NOTIFICATIONS
// ============================================

const getNotifications = async (req, res) => {
    try {
        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 20)
        );

        const filter = {
            recipient: req.user._id
        };

        const [
            notifications,
            unreadCount,
            totalNotifications
        ] = await Promise.all([
            Notification.find(filter)
                .populate("order", "orderNumber status totalAmount")
                .populate("business", "name")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Notification.countDocuments({
                ...filter,
                isRead: false
            }),

            Notification.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            unreadCount,
            totalNotifications,
            currentPage: page,
            totalPages: Math.ceil(totalNotifications / limit),
            notifications
        });

    } catch (error) {
        console.error("Get notifications error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch notifications."
        });
    }
};


// ============================================
// MARK ONE NOTIFICATION AS READ
// ============================================

const markNotificationAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: notificationId,
                recipient: req.user._id
            },
            {
                $set: {
                    isRead: true
                }
            },
            {
                new: true
            }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });

    } catch (error) {
        console.error("Mark notification as read error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });
    }
};


// ============================================
// MARK ALL NOTIFICATIONS AS READ
// ============================================

const markAllNotificationsAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            {
                recipient: req.user._id,
                isRead: false
            },
            {
                $set: {
                    isRead: true
                }
            }
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark all notifications as read error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
};


// ============================================
// EXPORT CONTROLLERS
// ============================================

module.exports = {
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead
};
