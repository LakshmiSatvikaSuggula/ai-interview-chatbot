const Interview = require("../models/Interview");
const mongoose = require("mongoose");

exports.getUserAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const objectId = new mongoose.Types.ObjectId(userId);

    // 1️⃣ Total Interviews
    const totalInterviews = await Interview.countDocuments({ userId });

    // 2️⃣ Total Questions Answered
    const questionStats = await Interview.aggregate([
      { $match: { userId: objectId } },
      {
        $project: {
          questionCount: { $size: "$questions" }
        }
      },
      {
        $group: {
          _id: null,
          totalQuestions: { $sum: "$questionCount" }
        }
      }
    ]);

    const totalQuestionsAnswered = questionStats[0]?.totalQuestions || 0;

    // 3️⃣ Interview Score Statistics
    const interviewScoreStats = await Interview.aggregate([
      { $match: { userId: objectId } },
      {
        $group: {
          _id: null,
          averageInterviewScore: { $avg: "$totalScore" },
          bestInterviewScore: { $max: "$totalScore" },
          worstInterviewScore: { $min: "$totalScore" }
        }
      }
    ]);

    // 4️⃣ Question Score Statistics
    const questionScoreStats = await Interview.aggregate([
      { $match: { userId: objectId } },
      { $unwind: "$questions" },
      {
        $group: {
          _id: null,
          bestQuestionScore: { $max: "$questions.score" },
          worstQuestionScore: { $min: "$questions.score" },
          averageQuestionScore: { $avg: "$questions.score" }
        }
      }
    ]);

    // 5️⃣ Role-wise Performance
    const roleWisePerformance = await Interview.aggregate([
      { $match: { userId: objectId } },
      {
        $group: {
          _id: "$role",
          averageScore: { $avg: "$totalScore" },
          interviews: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          role: "$_id",
          interviews: 1,
          averageScore: { $round: ["$averageScore", 2] }
        }
      }
    ]);

    // 6️⃣ Score Trend (Progress Over Time)
    const scoreTrend = await Interview.aggregate([
      { $match: { userId: objectId } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt"
            }
          },
          averageScore: { $avg: "$totalScore" }
        }
      },
      { $sort: { "_id": 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id",
          averageScore: { $round: ["$averageScore", 2] }
        }
      }
    ]);

    res.json({
      totalInterviews,
      totalQuestionsAnswered,

      interviewStats: {
        averageInterviewScore:
          Number(interviewScoreStats[0]?.averageInterviewScore?.toFixed(2)) || 0,
        bestInterviewScore:
          interviewScoreStats[0]?.bestInterviewScore || 0,
        worstInterviewScore:
          interviewScoreStats[0]?.worstInterviewScore || 0
      },

      questionStats: {
        averageQuestionScore:
          Number(questionScoreStats[0]?.averageQuestionScore?.toFixed(2)) || 0,
        bestQuestionScore:
          questionScoreStats[0]?.bestQuestionScore || 0,
        worstQuestionScore:
          questionScoreStats[0]?.worstQuestionScore || 0
      },

      roleWisePerformance,
      scoreTrend
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};