const User = require("../models/User");
const Business = require("../models/Business");
const Order = require("../models/Order");

// GET SUPER ADMIN DASHBOARD STATISTICS
const getDashboardStats = async (req, res) => {
    try {
        // USER STATISTICS
        const userStats = await User.aggregate([
            {
                $match: {
                    isDeleted: { $ne: true }
                }
            },
            {
                $group: {
                    _id: "$role",
                    count: { $sum: 1 }
                }
            }
        ]);

        const users = {
            total: 0,
            customers: 0,
            businessOwners: 0,
            managers: 0,
            employees: 0,
            superAdmins: 0
        };

        userStats.forEach((item) => {
            users.total += item.count;

            if (item._id === "customer") users.customers = item.count;
            if (item._id === "business_owner") users.businessOwners = item.count;
            if (item._id === "manager") users.managers = item.count;
            if (item._id === "employee") users.employees = item.count;
            if (item._id === "super_admin") users.superAdmins = item.count;
        });

        // BUSINESS STATISTICS
        const businessStats = await Business.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]);

        const businesses = {
            total: 0,
            pending: 0,
            approved: 0,
            rejected: 0,
            suspended: 0,
            archived: 0
        };

        businessStats.forEach((item) => {
            businesses.total += item.count;

            if (item._id && businesses[item._id] !== undefined) {
                businesses[item._id] = item.count;
            }
        });

        // ORDER STATISTICS
        const orderStats = await Order.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 }
                }
            }
        ]);

        const orders = {
            total: 0,
            pending: 0,
            confirmed: 0,
            processing: 0,
            ready: 0,
            shipped: 0,
            delivered: 0,
            cancelled: 0
        };

        orderStats.forEach((item) => {
            orders.total += item.count;

            if (item._id && orders[item._id] !== undefined) {
                orders[item._id] = item.count;
            }
        });

        // SALES STATISTICS
        const salesResult = await Order.aggregate([
            {
                $match: {
                    status: { $ne: "cancelled" }
                }
            },
            {
                $group: {
                    _id: null,
                    totalSales: { $sum: "$totalAmount" }
                }
            }
        ]);

        const totalSales =
            salesResult.length > 0 ? salesResult[0].totalSales : 0;

        // COMPLETED SALES (DELIVERED ORDERS)
        const completedSalesResult = await Order.aggregate([
            {
                $match: {
                    status: "delivered"
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: "$totalAmount" }
                }
            }
        ]);

        const completedSales =
            completedSalesResult.length > 0
                ? completedSalesResult[0].total
                : 0;

        return res.status(200).json({
            success: true,
            message: "Dashboard statistics retrieved successfully.",
            dashboard: {
                users,
                businesses,
                orders,
                sales: {
                    totalSales,
                    completedSales
                }
            }
        });

    } catch (error) {
        console.error("Super Admin Dashboard Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve dashboard statistics.",
            error: error.message
        });
    }
};


// GET SUPER ADMIN SALES ANALYTICS
const getSalesAnalytics = async (req, res) => {
    try {
        const now = new Date();

        // Start of today
        const today = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate()
        );

        // Last 7 days, including today
        const sevenDaysAgo = new Date(today);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

        // DAILY SALES
        const dailySales = await Order.aggregate([
            {
                $match: {
                    status: { $ne: "cancelled" },
                    createdAt: { $gte: sevenDaysAgo }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                        day: { $dayOfMonth: "$createdAt" }
                    },
                    totalSales: { $sum: "$totalAmount" },
                    totalOrders: { $sum: 1 }
                }
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1,
                    "_id.day": 1
                }
            }
        ]);

        // MONTHLY SALES - LAST 12 MONTHS
        const twelveMonthsAgo = new Date(
            now.getFullYear(),
            now.getMonth() - 11,
            1
        );

        const monthlySales = await Order.aggregate([
            {
                $match: {
                    status: { $ne: "cancelled" },
                    createdAt: { $gte: twelveMonthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    totalSales: { $sum: "$totalAmount" },
                    totalOrders: { $sum: 1 }
                }
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.month": 1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            message: "Sales analytics retrieved successfully.",
            analytics: {
                dailySales,
                monthlySales
            }
        });

    } catch (error) {
        console.error("Super Admin Sales Analytics Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sales analytics.",
            error: error.message
        });
    }
};


 // GET TOP-PERFORMING BUSINESSES
const getTopBusinessesBySales = async (req, res) => {
    try {
        const topBusinesses = await Order.aggregate([
            {
                $match: {
                    status: { $ne: "cancelled" }
                }
            },
            {
                $group: {
                    _id: "$business",
                    totalSales: { $sum: "$totalAmount" },
                    totalOrders: { $sum: 1 }
                }
            },
            {
                $lookup: {
                    from: "businesses",
                    localField: "_id",
                    foreignField: "_id",
                    as: "business"
                }
            },
            {
                $unwind: "$business"
            },
            {
                $project: {
                    _id: 0,
                    businessId: "$business._id",
                    businessName: "$business.name",
                    category: "$business.category",
                    status: "$business.status",
                    totalSales: 1,
                    totalOrders: 1
                }
            },
            {
                $sort: {
                    totalSales: -1
                }
            },
            {
                $limit: 10
            }
        ]);

        return res.status(200).json({
            success: true,
            message: "Top-performing businesses retrieved successfully.",
            count: topBusinesses.length,
            businesses: topBusinesses
        });

    } catch (error) {
        console.error("Top Businesses Analytics Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve top-performing businesses.",
            error: error.message
        });
    }
};



 // GET MOST ORDERED PRODUCTS
const getMostOrderedProducts = async (req, res) => {
    try {
        const mostOrderedProducts = await Order.aggregate([
            {
                $match: {
                    status: { $ne: "cancelled" }
                }
            },
            {
                $unwind: "$items"
            },
            {
                $group: {
                    _id: {
                        product: "$items.product",
                        productName: "$items.productName"
                    },
                    totalQuantitySold: {
                        $sum: "$items.quantity"
                    },
                    totalOrders: {
                        $sum: 1
                    },
                    totalRevenue: {
                        $sum: "$items.subtotal"
                    }
                }
            },
            {
                $sort: {
                    totalQuantitySold: -1
                }
            },
            {
                $limit: 10
            },
            {
                $project: {
                    _id: 0,
                    productId: "$_id.product",
                    productName: "$_id.productName",
                    totalQuantitySold: 1,
                    totalOrders: 1,
                    totalRevenue: 1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            message: "Most ordered products retrieved successfully.",
            count: mostOrderedProducts.length,
            products: mostOrderedProducts
        });

    } catch (error) {
        console.error("Most Ordered Products Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve most ordered products.",
            error: error.message
        });
    }
};

module.exports = {
    getDashboardStats,
    getSalesAnalytics,
    getTopBusinessesBySales,
    getMostOrderedProducts
};
