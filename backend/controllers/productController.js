
const Product = require("../models/Product");
const Business = require("../models/Business");
const {
    uploadImage,
    deleteImage,
    getProductImageUrls
} = require("../services/imageService");


// ADD PRODUCT
const addProduct = async (req, res) => {
    try {
        const {
            name,
            sku,
            category,
            description,
            price,
            costPrice,
            stock,
            lowStockThreshold,
            unit
        } = req.body;

        // Validate required fields
        if (!name || !sku || !category || price === undefined) {
            return res.status(400).json({
                success: false,
                message: "Name, SKU, category, and price are required."
            });
        }

        // Validate numeric values
        if (
            !Number.isFinite(price) ||
            price < 0 ||
            (costPrice !== undefined &&
                (!Number.isFinite(costPrice) || costPrice < 0)) ||
            (stock !== undefined &&
                (!Number.isInteger(stock) || stock < 0)) ||
            (lowStockThreshold !== undefined &&
                (!Number.isInteger(lowStockThreshold) ||
                    lowStockThreshold < 0))
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid non-negative product values."
            });
        }

        // Verify business ownership
        const business = await Business.findOne({
            _id: req.params.businessId,
            owner: req.user._id,
            isActive: true
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found or you do not have access."
            });
        }

        // Create product
        const product = await Product.create({
            business: business._id,
            name,
            sku: sku.trim().toUpperCase(),
            category,
            description,
            price,
            costPrice,
            stock,
            lowStockThreshold,
            unit
        });

        return res.status(201).json({
            success: true,
            message: "Product added successfully.",
            product
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A product with this SKU already exists in this business."
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to add product.",
            error: error.message
        });
    }
};


const getProducts = async (req, res) => {
    try {
        const { businessId } = req.params;
        const { search, category } = req.query;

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

        // Build product filter
        const filter = {
            business: business._id,
            isDeleted: false
        };

        // Search by product name or SKU
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { sku: { $regex: search, $options: "i" } }
            ];
        }

        // Filter by category
        if (category) {
            filter.category = category;
        }

        const products = await Product.find(filter)
            .sort({ createdAt: -1 });
          const productsWithImages = products.map((product) => {
    const productData = product.toObject();

    return {
        ...productData,
        imageUrls: getProductImageUrls(product.image?.publicId)
    };
});

return res.status(200).json({
    success: true,
    count: productsWithImages.length,
    products: productsWithImages
});

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve products.",
            error: error.message
        });
    }
};


const updateProduct = async (req, res) => {
    try {
        const { businessId, productId } = req.params;

        const allowedFields = [
            "name",
            "sku",
            "category",
            "description",
            "price",
            "costPrice",
            "stock",
            "lowStockThreshold",
            "unit",
            "isActive"
        ];

        // Find business owned by logged-in user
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
            isDeleted: false
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        // Update only allowed fields
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                product[field] = req.body[field];
            }
        }

        // Validate numeric fields
        if (
            !Number.isFinite(product.price) ||
            product.price < 0 ||
            !Number.isFinite(product.costPrice) ||
            product.costPrice < 0 ||
            !Number.isInteger(product.stock) ||
            product.stock < 0 ||
            !Number.isInteger(product.lowStockThreshold) ||
            product.lowStockThreshold < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid non-negative product values."
            });
        }

        if (
            typeof product.name !== "string" ||
            !product.name.trim() ||
            typeof product.sku !== "string" ||
            !product.sku.trim() ||
            typeof product.category !== "string" ||
            !product.category.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, SKU, and category cannot be empty."
            });
        }

        if (typeof product.isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false."
            });
        }

        product.sku = product.sku.trim().toUpperCase();

        await product.save();

        return res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            product
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This SKU already exists in your business."
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update product.",
            error: error.message
        });
    }
};



const deleteProduct = async (req, res) => {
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

        // Find product before deleting it
        const product = await Product.findOne({
            _id: productId,
            business: business._id
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        // Permanently delete product from MongoDB
        await Product.deleteOne({
            _id: product._id,
            business: business._id
        });

        // Delete associated Cloudinary image
        if (product.image?.publicId) {
            try {
                await deleteImage(product.image.publicId);
            } catch (imageError) {
                console.error(
                    "Cloudinary image deletion failed:",
                    imageError.message
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Product and associated image deletion processed successfully.",
            product: {
                id: product._id,
                name: product.name,
                sku: product.sku
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to delete product.",
            error: error.message
        });
    }
};


const uploadProductImage = async (req, res) => {
    let uploadedImage = null;

    try {
        const { businessId, productId } = req.params;

        // Check that an image was provided
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a product image."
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
                message: "Product not found."
            });
        }

        // Upload new image to Cloudinary
        uploadedImage = await uploadImage(req.file.buffer);

        // Remember previous image
        const previousPublicId = product.image?.publicId;

        // Save new image information
        product.image = {
            url: uploadedImage.url,
            publicId: uploadedImage.publicId
        };

        await product.save();

        // Delete previous image only after successful save
        if (previousPublicId) {
            try {
                await deleteImage(previousPublicId);
            } catch (deleteError) {
                console.error("Previous image deletion failed:", deleteError.message);
            }
        }

        return res.status(200).json({
            success: true,
            message: "Product image uploaded successfully.",
            image: product.image,
            product
        });

    } catch (error) {
        // Clean up newly uploaded image if database update failed
        if (uploadedImage?.publicId) {
            try {
                await deleteImage(uploadedImage.publicId);
            } catch (deleteError) {
                console.error("Image cleanup failed:", deleteError.message);
            }
        }

        return res.status(500).json({
            success: false,
            message: "Failed to upload product image.",
            error: error.message
        });
    }
};
module.exports = {
    addProduct,
    getProducts,
    updateProduct,
    deleteProduct,
    uploadProductImage
};
