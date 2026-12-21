require("dotenv").config();

const sendEmail = require("../services/emailService");

const testEmail = async () => {
    try {
        await sendEmail({
            to: process.env.EMAIL_USER,
            subject: "BizFlow Email Test",
            html: `
                <h2>Welcome to BizFlow!</h2>
                <p>Your email service is working successfully.</p>
                <p>This is a test email from your BizFlow application.</p>
            `
        });

        console.log("Test email sent successfully!");
    } catch (error) {
        console.error("Test failed:", error.message);
    }
};

testEmail();