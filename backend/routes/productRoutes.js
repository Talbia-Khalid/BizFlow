
const express = require("express");
const router = express.Router();

const {
    addProduct,
    getProducts,
    updateProduct,
    deleteProduct,
    uploadProductImage
} = require("../controllers/productController");

const upload = require("../middleware/uploadMiddleware");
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

// Upload or replace product image
router.post(
    "/:businessId/:productId/image",
    upload.single("image"),
    uploadProductImage
);

module.exports = router;
