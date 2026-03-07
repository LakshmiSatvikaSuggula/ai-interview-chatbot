const express = require("express");
const router = express.Router();
const { getUserAnalytics } = require("../controllers/analyticsController");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/", authMiddleware, getUserAnalytics);

module.exports = router;