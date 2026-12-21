
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Business = require("../models/Business");
const sendEmail = require("../services/emailService");

// ADD TEAM MEMBER
const addTeamMember = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            role,
            jobTitle,
            joiningDate,
            salary
        } = req.body;

        const { businessId } = req.params;

        // Validate required fields
        if (!name || !email || !password || !phone || !role || !jobTitle) {
            return res.status(400).json({
                success: false,
                message: "Name, email, password, phone, role and job title are required."
            });
        }

        // Validate role
        if (!["manager", "employee"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be manager or employee."
            });
        }

        // Validate password
        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        // Validate email
        const normalizedEmail = email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        // Validate business ownership
        const business = await Business.findOne({
            _id: businessId,
            owner: req.user._id
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found or access denied."
            });
        }

        // Check duplicate email
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        // Validate optional salary
        if (
            salary !== undefined &&
            (typeof salary !== "number" ||
                !Number.isFinite(salary) ||
                salary < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Salary must be a valid non-negative number."
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create staff account
        const member = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone: phone.trim(),
            role,
            jobTitle: jobTitle.trim(),
            joiningDate: joiningDate || null,
            salary: salary ?? null,
            business: business._id
        });

        // Send welcome email
        let emailSent = false;

        try {
            await sendEmail({
                to: member.email,
                subject: `Welcome to ${business.name} - BizFlow`,
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2>Welcome to BizFlow!</h2>

                        <p>Hello ${member.name},</p>

                        <p>
                            You have been added to
                            <strong>${business.name}</strong>
                            as a <strong>${member.jobTitle}</strong>.
                        </p>

                        <p>
                            Your account has been created successfully.
                            Please contact your business owner for your
                            login instructions.
                        </p>

                        <p>Welcome aboard!</p>

                        <strong>BizFlow Team</strong>
                    </div>
                `
            });

            emailSent = true;

        } catch (emailError) {
            console.error("Welcome email failed:", emailError.message);
        }

        // Success response
        return res.status(201).json({
            success: true,
            message: "Team member added successfully.",
            emailSent,
            member: {
                id: member._id,
                name: member.name,
                email: member.email,
                phone: member.phone,
                role: member.role,
                jobTitle: member.jobTitle,
                joiningDate: member.joiningDate,
                salary: member.salary,
                business: member.business
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to add team member.",
            error: error.message
        });
    }
};


// GET TEAM MEMBERS
const getTeamMembers = async (req, res) => {
    try {
        const { businessId } = req.params;

        const business = await Business.findOne({
            _id: businessId,
            owner: req.user._id
        });

        if (!business) {
            return res.status(404).json({
                success: false,
                message: "Business not found or access denied."
            });
        }

        const members = await User.find({
            business: business._id
        }).select("-password");

        return res.status(200).json({
            success: true,
            count: members.length,
            members
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to fetch team members.",
            error: error.message
        });
    }
};


module.exports = {
    addTeamMember,
    getTeamMembers
};
