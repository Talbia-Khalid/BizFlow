
const express = require("express");
const router = express.Router();

const {
    createBusiness,
    getMyBusinesses
} = require("../controllers/businessController");

const protect = require("../middleware/authMiddleware");

// All business routes require authentication
router.post("/", protect, createBusiness);
router.get("/my-businesses", protect, getMyBusinesses);

module.exports = router;
