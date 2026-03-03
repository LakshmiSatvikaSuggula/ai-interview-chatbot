const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  startInterview,
  generateQuestion,
  submitAnswer,
  getSummary
} = require("../controllers/InterviewController");

router.post("/start", authMiddleware, startInterview);
router.post("/question", authMiddleware, generateQuestion);
router.post("/answer", authMiddleware, submitAnswer);
router.get("/summary/:interviewId", authMiddleware, getSummary);

module.exports = router;