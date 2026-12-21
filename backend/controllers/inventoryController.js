
const Business = require("../models/Business");
const Product = require("../models/Product");
const InventoryMovement = require("../models/InventoryMovement");

// ADJUST STOCK
const adjustStock = async (req, res) => {
    try {
        const { businessId, productId } = req.params;
        const { type, quantity, reason } = req.body;

        // Validate input
        if (!["stock_in", "stock_out"].includes(type)) {
            return res.status(400).json({
                success: false,
                message: "Type must be stock_in or stock_out."
            });
        }

        if (!Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive whole number."
            });
        }

        // Verify business ownership
        const business = await Business.findOne({
            _id: businessId,
            owner: req.user._id,
            isActive: true
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found or you do not have access."
            });
        }

        // Find product belonging to this business
        const product = await Product.findOne({
            _id: productId,
            business: business._id,
            isDeleted: false,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Active product not found."
            });
        }

        const previousStock = product.stock;

        // Calculate stock change
        const stockChange = type === "stock_in"
            ? quantity
            : -quantity;

        const newStock = previousStock + stockChange;

        if (newStock < 0) {
            return res.status(400).json({
                success: false,
                message: "Insufficient stock. Available stock: " + previousStock
            });
        }

        // Update stock
        const updatedProduct = await Product.findOneAndUpdate(
            {
                _id: productId,
                business: business._id,
                isDeleted: false,
                isActive: true,
                stock: previousStock
            },
            {
                $inc: { stock: stockChange }
            },
            { new: true, runValidators: true }
        );

        if (!updatedProduct) {
            return res.status(409).json({
                success: false,
                message: "Stock changed during this request. Please try again."
            });
        }

        // Record inventory movement
        const movement = await InventoryMovement.create({
            business: business._id,
            product: product._id,
            performedBy: req.user._id,
            type,
            quantity,
            previousStock,
            newStock: updatedProduct.stock,
            reason: reason || ""
        });

        return res.status(200).json({
            success: true,
            message: "Stock updated successfully.",
            product: {
                id: updatedProduct._id,
                name: updatedProduct.name,
                previousStock,
                currentStock: updatedProduct.stock
            },
            movement
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update stock.",
            error: error.message
        });
    }
};


const getInventoryHistory = async (req, res) => {
    try {
        const { businessId, productId } = req.params;

        // Verify business ownership
        const business = await Business.findOne({
            _id: businessId,
            owner: req.user._id,
            isActive: true
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found or you do not have access."
            });
        }

        // Verify product belongs to this business
        const product = await Product.findOne({
            _id: productId,
            business: business._id,
            isDeleted: false
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        // Retrieve movement history
        const movements = await InventoryMovement.find({
            business: business._id,
            product: product._id
        })
            .populate("performedBy", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            product: {
                id: product._id,
                name: product.name,
                currentStock: product.stock,
                unit: product.unit
            },
            count: movements.length,
            movements
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve inventory history.",
            error: error.message
        });
    }
};


const getLowStockProducts = async (req, res) => {
    try {
        const { businessId } = req.params;

        // Verify business ownership
        const business = await Business.findOne({
            _id: businessId,
            owner: req.user._id,
            isActive: true
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found or you do not have access."
            });
        }

        // Find products at or below their stock threshold
        const products = await Product.find({
            business: business._id,
            isActive: true,
            isDeleted: { $ne: true },
            $expr: {
                $lte: ["$stock", "$lowStockThreshold"]
            }
        }).sort({ stock: 1 });

        const lowStockCount = products.filter(
            product => product.stock > 0
        ).length;

        const outOfStockCount = products.filter(
            product => product.stock === 0
        ).length;

        return res.status(200).json({
            success: true,
            summary: {
                totalAlerts: products.length,
                lowStockCount,
                outOfStockCount
            },
            products
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve low-stock products.",
            error: error.message
        });
    }
};

module.exports = {
    adjustStock,
    getInventoryHistory,
    getLowStockProducts
};

