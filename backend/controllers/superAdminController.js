
const Business = require("../models/Business");

// GET ALL BUSINESSES
const getAllBusinesses = async (req, res) => {
    try {
        const { status, search } = req.query;

        const filter = {};

        if (status) {
            filter.status = status;
        }

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } }
            ];
        }

        const businesses = await Business.find(filter)
            .populate("owner", "name email phone")
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: businesses.length,
            businesses
        });

    } catch (error) {
        console.error("Get all businesses error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch businesses.",
            error: error.message
        });
    }
};


// GET SINGLE BUSINESS DETAILS
const getBusinessDetails = async (req, res) => {
    try {
        const business = await Business.findById(req.params.businessId)
            .populate("owner", "name email phone role isActive")
            .populate("reviewedBy", "name email");

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found."
            });
        }

        return res.status(200).json({
            success: true,
            business
        });

    } catch (error) {
        console.error("Get business details error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch business details.",
            error: error.message
        });
    }
};


// APPROVE BUSINESS
const approveBusiness = async (req, res) => {
    try {
        const business = await Business.findById(req.params.businessId);

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found."
            });
        }

        if (business.status === "archived") {
            return res.status(400).json({
                success: false,
                message: "Archived businesses cannot be approved."
            });
        }

        business.status = "approved";
        business.isActive = true;
        business.reviewedBy = req.user._id;
        business.reviewedAt = new Date();
        business.rejectionReason = "";
        business.suspensionReason = "";

        await business.save();

        return res.status(200).json({
            success: true,
            message: "Business approved successfully.",
            business
        });

    } catch (error) {
        console.error("Approve business error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to approve business.",
            error: error.message
        });
    }
};


// REJECT BUSINESS
const rejectBusiness = async (req, res) => {
    try {
        const { reason } = req.body;

        if (!reason || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Rejection reason is required."
            });
        }

        const business = await Business.findById(req.params.businessId);

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found."
            });
        }

        if (business.status === "archived") {
            return res.status(400).json({
                success: false,
                message: "Archived businesses cannot be rejected."
            });
        }

        business.status = "rejected";
        business.isActive = false;
        business.reviewedBy = req.user._id;
        business.reviewedAt = new Date();
        business.rejectionReason = reason.trim();
        business.suspensionReason = "";

        await business.save();

        return res.status(200).json({
            success: true,
            message: "Business registration rejected.",
            business
        });

    } catch (error) {
        console.error("Reject business error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to reject business.",
            error: error.message
        });
    }
};


// SUSPEND BUSINESS
const suspendBusiness = async (req, res) => {
    try {
        const { reason } = req.body;

        if (!reason || !reason.trim()) {
            return res.status(400).json({
                success: false,
                message: "Suspension reason is required."
            });
        }

        const business = await Business.findById(req.params.businessId);

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found."
            });
        }

        if (business.status !== "approved") {
            return res.status(400).json({
                success: false,
                message: "Only approved businesses can be suspended."
            });
        }

        business.status = "suspended";
        business.isActive = false;
        business.suspensionReason = reason.trim();

        await business.save();

        return res.status(200).json({
            success: true,
            message: "Business suspended successfully.",
            business
        });

    } catch (error) {
        console.error("Suspend business error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to suspend business.",
            error: error.message
        });
    }
};


// RESTORE SUSPENDED BUSINESS
const restoreBusiness = async (req, res) => {
    try {
        const business = await Business.findById(req.params.businessId);

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found."
            });
        }

        if (business.status !== "suspended") {
            return res.status(400).json({
                success: false,
                message: "Only suspended businesses can be restored."
            });
        }

        business.status = "approved";
        business.isActive = true;
        business.suspensionReason = "";
        business.reviewedBy = req.user._id;
        business.reviewedAt = new Date();

        await business.save();

        return res.status(200).json({
            success: true,
            message: "Business restored successfully.",
            business
        });

    } catch (error) {
        console.error("Restore business error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to restore business.",
            error: error.message
        });
    }
};


// ARCHIVE BUSINESS
const archiveBusiness = async (req, res) => {
    try {
        const business = await Business.findById(req.params.businessId);

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found."
            });
        }

        if (business.status === "archived") {
            return res.status(400).json({
                success: false,
                message: "Business is already archived."
            });
        }

        business.status = "archived";
        business.isActive = false;
        business.reviewedBy = req.user._id;
        business.reviewedAt = new Date();

        await business.save();

        return res.status(200).json({
            success: true,
            message: "Business archived successfully.",
            business
        });

    } catch (error) {
        console.error("Archive business error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to archive business.",
            error: error.message
        });
    }
};


module.exports = {
    getAllBusinesses,
    getBusinessDetails,
    approveBusiness,
    rejectBusiness,
    suspendBusiness,
    restoreBusiness,
    archiveBusiness
};
