const mongoose = require("mongoose");

const interviewSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    role: {
        type: String,
        required: true
    },
    experienceLevel: {
        type: String,
        required: true
    },
    questions: [
        {
            question: String,
            answer: String,
            feedback: {
                score: Number,
                strengths: String,
                weaknesses: String,
                improvement: String
            },
            score: Number
        }
    ],
    totalScore: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Interview", interviewSchema);