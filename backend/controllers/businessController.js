
const Business = require("../models/Business");

// CREATE BUSINESS
const createBusiness = async (req, res) => {
    try {
        const {
            name,
            category,
            description,
            email,
            phone,
            address
        } = req.body;

        if (!name || !category) {
            return res.status(400).json({
                success: false,
                message: "Business name and category are required."
            });
        }

        // Generate a URL-friendly unique slug
        const baseSlug = name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

        let slug = baseSlug;
        let counter = 1;

        while (await Business.findOne({ slug })) {
            slug = `${baseSlug}-${counter}`;
            counter++;
        }

        const business = await Business.create({
            name,
            slug,
            category,
            description,
            email,
            phone,
            address,
            owner: req.user._id
        });
            // Assign business owner role to the user
       if (req.user.role === "customer") {
       req.user.role = "business_owner";
       await req.user.save();
     }

        return res.status(201).json({
            success: true,
            message: "Business created successfully.",
            business
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to create business.",
            error: error.message
        });
    }
};

// GET MY BUSINESSES
const getMyBusinesses = async (req, res) => {
    try {
        const businesses = await Business.find({
            owner: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: businesses.length,
            businesses
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch businesses.",
            error: error.message
        });
    }
};

module.exports = {
    createBusiness,
    getMyBusinesses
};
