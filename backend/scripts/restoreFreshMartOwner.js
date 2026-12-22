
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");
const Business = require("../models/Business");

const restoreOwner = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const businessId = "6b29251e33922adef20b0e0e";
        const newOwnerId = "6b29f8b936a6dc737463f4cc";

        const business = await Business.findById(businessId);

        if (!business) {
            throw new Error("Fresh Mart business not found.");
        }

        const newOwner = await User.findById(newOwnerId);

        if (!newOwner) {
            throw new Error("New owner account not found.");
        }

        // Confirm the old owner account is missing
        const oldOwner = await User.findById(business.owner);

        if (oldOwner) {
            throw new Error(
                "The existing owner account still exists. Recovery stopped."
            );
        }

        // Only allow the newly registered customer account
        if (newOwner.role !== "customer") {
            throw new Error("New account is not a customer account.");
        }

        if (newOwner.isDeleted || !newOwner.isActive) {
            throw new Error("New owner account is inactive.");
        }

        if (
            newOwner.business &&
            newOwner.business.toString() !== business._id.toString()
        ) {
            throw new Error("Account is already linked to another business.");
        }

        if (
            newOwner.email.toLowerCase() !==
            business.email.toLowerCase()
        ) {
            throw new Error("Account email does not match business email.");
        }

        // Restore business ownership
        business.owner = newOwner._id;
        await business.save();

        // Assign business owner role
        newOwner.role = "business_owner";
        newOwner.business = business._id;
        await newOwner.save();

        console.log("Fresh Mart ownership restored successfully!");
        console.log("Business:", business.name);
        console.log("Owner:", newOwner.name);
        console.log("Email:", newOwner.email);
        console.log("Role:", newOwner.role);

    } catch (error) {
        console.error("Owner recovery failed:", error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

restoreOwner();
