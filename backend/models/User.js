
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true,
            minlength: 6,
            select: false
        },

        role: {
            type: String,
            enum: [
                "super_admin",
                "business_owner",
                "manager",
                "employee",
                "customer"
            ],
            default: "customer"
        },

        business: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Business",
            default: null
        },

        phone: {
            type: String,
            trim: true,
            default: ""
        },

        jobTitle: {
            type: String,
            trim: true,
            default: ""
        },

        joiningDate: {
            type: Date,
            default: null
        },

        salary: {
            type: Number,
            min: 0,
            default: null
        },

        isActive: {
            type: Boolean,
            default: true
        },

        // Soft Delete Fields
        isDeleted: {
            type: Boolean,
            default: false
        },

        deletedAt: {
            type: Date,
            default: null
        },

        // Password Reset Fields
        resetPasswordToken: {
            type: String,
            default: null,
            select: false
        },

        resetPasswordExpires: {
            type: Date,
            default: null,
            select: false
        }

    },
    
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
