
const express = require("express");
const router = express.Router();

const {
    addTeamMember,
    getTeamMembers,
    updateTeamMember,
    updateTeamMemberStatus,
    deleteTeamMember
} = require("../controllers/teamController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

router.use(protect);
router.use(authorizeRoles("business_owner"));

router.post("/:businessId/members", addTeamMember);

router.get("/:businessId/members", getTeamMembers);

router.put("/:businessId/members/:memberId", updateTeamMember);

router.patch(
    "/:businessId/members/:memberId/status",
    updateTeamMemberStatus
);

router.delete(
    "/:businessId/members/:memberId",
    deleteTeamMember
);

module.exports = router;
