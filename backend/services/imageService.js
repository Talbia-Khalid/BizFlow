
const cloudinary = require("../config/cloudinary");

// Upload product image
const uploadImage = (fileBuffer) =>
    new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "bizflow/products",
                resource_type: "image",
                transformation: [
                    {
                        width: 1200,
                        height: 1200,
                        crop: "limit",
                        quality: "auto",
                        fetch_format: "auto"
                    }
                ]
            },
            (error, result) => {
                if (error) return reject(error);

                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                    width: result.width,
                    height: result.height
                });
            }
        );

        uploadStream.end(fileBuffer);
    });

// Generate optimized product image URLs
const getProductImageUrls = (publicId) => {
    if (!publicId) {
        return {
            card: "",
            detail: ""
        };
    }

    const card = cloudinary.url(publicId, {
        secure: true,
        transformation: [
            {
                width: 600,
                height: 600,
                crop: "fill",
                gravity: "auto",
                quality: "auto",
                fetch_format: "auto"
            }
        ]
    });

    const detail = cloudinary.url(publicId, {
        secure: true,
        transformation: [
            {
                width: 1200,
                height: 1200,
                crop: "limit",
                quality: "auto",
                fetch_format: "auto"
            }
        ]
    });

    return { card, detail };
};

// Delete product image
const deleteImage = async (publicId) => {
    if (!publicId) return;

    return cloudinary.uploader.destroy(publicId);
};

module.exports = {
    uploadImage,
    deleteImage,
    getProductImageUrls
};
