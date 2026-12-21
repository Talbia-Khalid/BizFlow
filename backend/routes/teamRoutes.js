const express = require("express");
const router = express.Router();

const {
    addTeamMember,
    getTeamMembers
} = require("../controllers/teamController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// All team routes require business owner authentication
router.use(protect);
router.use(authorizeRoles("business_owner"));

router.post("/:businessId/members", addTeamMember);
router.get("/:businessId/members", getTeamMembers);

module.exports = router;
