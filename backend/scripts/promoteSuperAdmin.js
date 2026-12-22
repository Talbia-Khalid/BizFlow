
require("dotenv").config();

const connectDB = require("../config/db");
const User = require("../models/User");

const promoteSuperAdmin = async () => {
    try {
        await connectDB();

        const email = "talbiakhalid0@gmail.com";

        const user = await User.findOne({
            email: email.toLowerCase(),
            isDeleted: false
        });

        if (!user) {
            console.log("User not found. Please register this email first.");
            process.exitCode = 1;
            return;
        }

        user.role = "super_admin";
        await user.save();

        console.log("Super Admin account updated successfully.");
        console.log("Email:", user.email);
        console.log("Role:", user.role);

    } catch (error) {
        console.error("Super Admin promotion failed:", error.message);
        process.exitCode = 1;
    } finally {
        const mongoose = require("mongoose");
        await mongoose.disconnect();
    }
};

promoteSuperAdmin();
