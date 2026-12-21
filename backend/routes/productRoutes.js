
const express = require("express");
const router = express.Router();

const {
    addProduct,
    getProducts,
    updateProduct,
    deleteProduct
} = require("../controllers/productController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(protect);
router.use(authorizeRoles("business_owner"));

// Add product
router.post("/:businessId", addProduct);

// Get all products
router.get("/:businessId", getProducts);

// Update product
router.put("/:businessId/:productId", updateProduct);

// Permanently delete product
router.delete("/:businessId/:productId", deleteProduct);

module.exports = router;
