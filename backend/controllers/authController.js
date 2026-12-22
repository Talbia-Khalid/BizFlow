
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const sendEmail = require("../services/emailService");

// REGISTER USER
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, email and password."
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "customer"
        });

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // SEND REGISTRATION WELCOME EMAIL
        let welcomeEmailSent = false;

        try {
            await sendEmail({
                to: user.email,
                subject: "Welcome to BizFlow!",
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2>Welcome to BizFlow, ${user.name}!</h2>

                        <p>Your account has been successfully created.</p>

                        <p>You can now log in to BizFlow and start managing your activities.</p>

                        <p>We are happy to have you with us!</p>

                        <br>

                        <p>Regards,<br>
                        <strong>BizFlow Team</strong></p>
                    </div>
                `
            });

            welcomeEmailSent = true;
            console.log("Welcome email sent to:", user.email);

        } catch (emailError) {
            console.error(
                "Registration welcome email failed:",
                emailError.message
            );
        }

        return res.status(201).json({
            success: true,
            message: "Registration successful.",
            welcomeEmailSent,
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Registration Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error during registration."
        });
    }
};


// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password."
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        if (!user.isActive || user.isDeleted) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive."
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error during login."
        });
    }
};


// GET LOGGED-IN USER PROFILE
const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
};


// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || typeof email !== "string") {
            return res.status(400).json({
                success: false,
                message: "Please provide your registered email address."
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({
            email: normalizedEmail,
            isActive: true,
            isDeleted: false
        });

        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If an account exists with this email, a password reset link will be sent."
            });
        }

        // Generate secure reset token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Store hashed token only
        const hashedToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        user.resetPasswordToken = hashedToken;

        // Token expires in 15 minutes
        user.resetPasswordExpires = new Date(
            Date.now() + 15 * 60 * 1000
        );

        await user.save();

        const frontendUrl = (
            process.env.FRONTEND_URL || "http://localhost:3000"
        ).replace(/\/+$/, "");

        const resetLink =
            `${frontendUrl}/reset-password?token=${resetToken}`;

        try {
            await sendEmail({
                to: user.email,
                subject: "BizFlow - Password Reset Request",
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2>Password Reset Request</h2>

                        <p>Hello ${user.name},</p>

                        <p>We received a request to reset your BizFlow password.</p>

                        <p>
                            <a href="${resetLink}"
                               style="background: #344536; color: white;
                               padding: 12px 20px; text-decoration: none;
                               border-radius: 5px;">
                                Reset My Password
                            </a>
                        </p>

                        <p>This link expires in 15 minutes and can only be used once.</p>

                        <p>If you did not request this change, please ignore this email.</p>

                        <p>BizFlow Security Team</p>
                    </div>
                `
            });

        } catch (emailError) {
            console.error(
                "Password reset email failed:",
                emailError.message
            );

            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;

            await user.save();

            return res.status(500).json({
                success: false,
                message: "Unable to send password reset email. Please try again later."
            });
        }

        return res.status(200).json({
            success: true,
            message: "If an account exists with this email, a password reset link will be sent."
        });

    } catch (error) {
        console.error("Forgot Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while processing password reset request."
        });
    }
};


// RESET PASSWORD
const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (
            !token ||
            typeof token !== "string" ||
            !newPassword ||
            typeof newPassword !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Reset token and new password are required."
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() },
            isActive: true,
            isDeleted: false
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Reset link is invalid or has expired. Please request a new one."
            });
        }

        user.password = await bcrypt.hash(newPassword, 12);

        // Invalidate reset token
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        // Password change confirmation email
        try {
            await sendEmail({
                to: user.email,
                subject: "BizFlow - Password Changed Successfully",
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2>Password Changed Successfully</h2>

                        <p>Hello ${user.name},</p>

                        <p>Your BizFlow account password has been changed successfully.</p>

                        <p>If you did not make this change, please contact BizFlow support immediately.</p>

                        <p>BizFlow Security Team</p>
                    </div>
                `
            });

        } catch (emailError) {
            console.error(
                "Password change notification failed:",
                emailError.message
            );
        }

        return res.status(200).json({
            success: true,
            message: "Password reset successful. You can now log in with your new password."
        });

    } catch (error) {
        console.error("Reset Password Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error while resetting password."
        });
    }
};


module.exports = {
    registerUser,
    loginUser,
    getMe,
    forgotPassword,
    resetPassword
};
