
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Business = require("../models/Business");
const sendEmail = require("../services/emailService");

// ADD TEAM MEMBER
const addTeamMember = async (req, res) => {
    try {
        const {
            name, email, password, phone, role,
            jobTitle, joiningDate, salary
        } = req.body;

        const { businessId } = req.params;

        if (!name || !email || !password || !phone || !role || !jobTitle) {
            return res.status(400).json({
                success: false,
                message: "Name, email, password, phone, role and job title are required."
            });
        }

        if (!["manager", "employee"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be manager or employee."
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 6 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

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

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        if (
            salary !== undefined &&
            (typeof salary !== "number" ||
                !Number.isFinite(salary) || salary < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Salary must be a valid non-negative number."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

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

        let emailSent = false;

        try {
            await sendEmail({
                to: member.email,
                subject: `Welcome to ${business.name} - BizFlow`,
                html: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2>Welcome to BizFlow!</h2>
                        <p>Hello ${member.name},</p>
                        <p>You have been added to
                        <strong>${business.name}</strong>
                        as a <strong>${member.jobTitle}</strong>.</p>
                        <p>Your account has been created successfully.
                        Please contact your business owner for your
                        login instructions.</p>
                        <p>Welcome aboard!</p>
                        <strong>BizFlow Team</strong>
                    </div>
                `
            });

            emailSent = true;
        } catch (emailError) {
            console.error("Welcome email failed:", emailError.message);
        }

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

        // Exclude soft-deleted members
        const members = await User.find({
            business: business._id,
            isDeleted: { $ne: true }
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


// UPDATE TEAM MEMBER
const updateTeamMember = async (req, res) => {
    try {
        const { businessId, memberId } = req.params;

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

        const member = await User.findOne({
            _id: memberId,
            business: business._id,
            role: { $in: ["manager", "employee"] },
            isDeleted: { $ne: true }
        });

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Team member not found."
            });
        }

        const {
            name, email, phone, role,
            jobTitle, joiningDate, salary
        } = req.body;

        if (email !== undefined) {
            if (typeof email !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Email must be a string."
                });
            }

            const normalizedEmail = email.trim().toLowerCase();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailRegex.test(normalizedEmail)) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid email address."
                });
            }

            const duplicate = await User.findOne({
                email: normalizedEmail,
                _id: { $ne: memberId }
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "This email is already registered."
                });
            }

            member.email = normalizedEmail;
        }

        if (role !== undefined) {
            if (!["manager", "employee"].includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: "Role must be manager or employee."
                });
            }
            member.role = role;
        }

        if (salary !== undefined) {
            if (salary !== null &&
                (typeof salary !== "number" ||
                 !Number.isFinite(salary) || salary < 0)) {
                return res.status(400).json({
                    success: false,
                    message: "Salary must be a valid non-negative number."
                });
            }
            member.salary = salary;
        }

        if (name !== undefined) {
            if (typeof name !== "string" || !name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty."
                });
            }
            member.name = name.trim();
        }

        if (phone !== undefined) {
            if (typeof phone !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Phone must be a string."
                });
            }
            member.phone = phone.trim();
        }

        if (jobTitle !== undefined) {
            if (typeof jobTitle !== "string" || !jobTitle.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Job title cannot be empty."
                });
            }
            member.jobTitle = jobTitle.trim();
        }

        if (joiningDate !== undefined) {
            const parsedDate = joiningDate ? new Date(joiningDate) : null;

            if (parsedDate && Number.isNaN(parsedDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid joining date."
                });
            }

            member.joiningDate = parsedDate;
        }

        await member.save();

        return res.status(200).json({
            success: true,
            message: "Team member updated successfully.",
            member: {
                id: member._id,
                name: member.name,
                email: member.email,
                phone: member.phone,
                role: member.role,
                jobTitle: member.jobTitle,
                joiningDate: member.joiningDate,
                salary: member.salary,
                business: member.business,
                isActive: member.isActive
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update team member.",
            error: error.message
        });
    }
};


// ACTIVATE / DEACTIVATE TEAM MEMBER
const updateTeamMemberStatus = async (req, res) => {
    try {
        const { businessId, memberId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false."
            });
        }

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

        const member = await User.findOne({
            _id: memberId,
            business: business._id,
            role: { $in: ["manager", "employee"] },
            isDeleted: { $ne: true }
        });

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Team member not found."
            });
        }

        member.isActive = isActive;
        await member.save();

        return res.status(200).json({
            success: true,
            message: isActive
                ? "Team member activated successfully."
                : "Team member deactivated successfully.",
            member: {
                id: member._id,
                name: member.name,
                email: member.email,
                role: member.role,
                isActive: member.isActive
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to update team member status.",
            error: error.message
        });
    }
};


// SOFT DELETE TEAM MEMBER
const deleteTeamMember = async (req, res) => {
    try {
        const { businessId, memberId } = req.params;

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

        const member = await User.findOne({
            _id: memberId,
            business: business._id,
            role: { $in: ["manager", "employee"] },
            isDeleted: { $ne: true }
        });

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Team member not found or already deleted."
            });
        }

        member.isActive = false;
        member.isDeleted = true;
        member.deletedAt = new Date();

        await member.save();

        return res.status(200).json({
            success: true,
            message: "Team member deleted successfully. Historical records have been preserved.",
            member: {
                id: member._id,
                name: member.name,
                isActive: member.isActive,
                isDeleted: member.isDeleted,
                deletedAt: member.deletedAt
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to delete team member.",
            error: error.message
        });
    }
};
module.exports = {
    addTeamMember,
    getTeamMembers,
    updateTeamMember,
    updateTeamMemberStatus,
    deleteTeamMember
};
