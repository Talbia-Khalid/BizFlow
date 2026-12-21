
require("dotenv").config();

const mongoose = require("mongoose");
const Business = require("../models/Business");
const sendEmail = require("../services/emailService");

const testBusinessEmail = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const business = await Business.findById(
            "6b29251e33922adef20b0e0e"
        );

        if (!business || !business.email) {
            throw new Error("Business email not found.");
        }

        await sendEmail({
            to: business.email,
            subject: "BizFlow - Business Notification Test",
            html: `
                <h2>Email Configuration Successful!</h2>
                <p>Hello ${business.name},</p>
                <p>Your business notification email is now configured correctly.</p>
                <p>BizFlow will use this email for new order notifications.</p>
            `
        });

        console.log("Business notification test email sent successfully.");
        console.log("Recipient:", business.email);

    } catch (error) {
        console.error("Email test failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

testBusinessEmail();
