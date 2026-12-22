
const mongoose = require("mongoose");

const Business = require("../models/Business");
const Order = require("../models/Order");
const Product = require("../models/Product");

// BUSINESS OWNER DASHBOARD
const getBusinessDashboard = async (req, res) => {
    try {
        const { businessId } = req.params;

        // 1. Validate business ID
        if (!mongoose.Types.ObjectId.isValid(businessId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid business ID."
            });
        }

        // 2. Verify ownership and business approval
        const business = await Business.findOne({
            _id: businessId,
            owner: req.user._id,
            status: "approved",
            isActive: true
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Approved business not found or you do not have access."
            });
        }

        const businessFilter = {
            business: business._id
        };

        const activeOrdersFilter = {
            ...businessFilter,
            status: { $ne: "cancelled" }
        };

        // 3. Calculate revenue
        const revenueResult = await Order.aggregate([
            { $match: activeOrdersFilter },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$totalAmount" }
                }
            }
        ]);

        const totalRevenue = revenueResult[0]?.totalRevenue || 0;

        // 4. Calculate total orders
        const totalOrders = await Order.countDocuments(businessFilter);

        // 5. Calculate unique customers
        const customerResult = await Order.distinct(
            "customer",
            activeOrdersFilter
        );

        const totalCustomers = customerResult.length;

        // 6. Calculate active products
        const totalProducts = await Product.countDocuments({
            ...businessFilter,
            isActive: true,
            isDeleted: false
        });

        // 7. Calculate low-stock products
        const lowStockProducts = await Product.countDocuments({
            ...businessFilter,
            isActive: true,
            isDeleted: false,
            $expr: {
                $lte: ["$stock", "$lowStockThreshold"]
            }
        });

        // 8. Calculate this month's revenue
        const now = new Date();

        const currentMonthStart = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );

        const previousMonthStart = new Date(
            now.getFullYear(),
            now.getMonth() - 1,
            1
        );

        const monthlyRevenue = await Order.aggregate([
            {
                $match: {
                    ...activeOrdersFilter,
                    createdAt: { $gte: currentMonthStart }
                }
            },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: "$totalAmount" }
                }
            }
        ]);

        const previousMonthRevenue = await Order.aggregate([
            {
                $match: {
                    ...activeOrdersFilter,
                    createdAt: {
                        $gte: previousMonthStart,
                        $lt: currentMonthStart
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    revenue: { $sum: "$totalAmount" }
                }
            }
        ]);

        const currentRevenue = monthlyRevenue[0]?.revenue || 0;
        const previousRevenue = previousMonthRevenue[0]?.revenue || 0;

        let revenueGrowth = null;

        if (previousRevenue > 0) {
            revenueGrowth = Number(
                (
                    ((currentRevenue - previousRevenue) /
                        previousRevenue) *
                    100
                ).toFixed(1)
            );
        } else if (currentRevenue > 0) {
            revenueGrowth = null;
        } else {
            revenueGrowth = 0;
        }

        // 9. Fetch recent orders
        const recentOrders = await Order.find(businessFilter)
            .sort({ createdAt: -1 })
            .limit(5)
            .select(
                "orderNumber customerName totalAmount status createdAt"
            )
            .lean();

        // 10. Send dashboard response
        return res.status(200).json({
            success: true,
            business: {
                id: business._id,
                name: business.name,
                status: business.status
            },
            stats: {
                totalRevenue,
                totalOrders,
                totalCustomers,
                totalProducts,
                lowStockProducts,
                currentMonthRevenue: currentRevenue,
                previousMonthRevenue,
                revenueGrowth
            },
            recentOrders
        });

    } catch (error) {
        console.error("Business dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load business dashboard."
        });
    }
};

module.exports = { getBusinessDashboard };
