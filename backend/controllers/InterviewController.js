const axios = require("axios");
const Interview = require("../models/Interview");

// START INTERVIEW
exports.startInterview = async (req, res) => {
  try {
    console.log("REQ.USER:", req.user);
    const { role, experienceLevel } = req.body;

    const prompt = `Generate one technical interview question for a ${experienceLevel} ${role} candidate. Return only the question.`;

    const response = await axios.post("http://localhost:11434/api/generate", {
      model: "phi",
      prompt,
      stream: false
    });

    const question = response.data.response.trim();

    const interview = await Interview.create({
      userId: req.user.id,
      role,
      experienceLevel,
      questions: [{ question }],
      totalScore: 0
    });

    res.json({
      interviewId: interview._id,
      question
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GENERATE NEXT QUESTION (optional)
exports.generateQuestion = async (req, res) => {
  try {
    const { interviewId } = req.body;

    const interview = await Interview.findById(interviewId);
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    const prompt = `Generate one technical interview question for a ${interview.experienceLevel} ${interview.role} candidate. Return only the question.`;

    const response = await axios.post("http://localhost:11434/api/generate", {
      model: "phi",
      prompt,
      stream: false
    });

    const question = response.data.response.trim();

    interview.questions.push({ question });
    await interview.save();

    res.json({ question });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// SUBMIT ANSWER & EVALUATE (robust)
exports.submitAnswer = async (req, res) => {
  try {
    const { interviewId, questionIndex, answer } = req.body;

    if (!answer) return res.status(400).json({ message: "Answer is required" });

    const interview = await Interview.findById(interviewId);
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    const questionObj = interview.questions[questionIndex];
    if (!questionObj) return res.status(400).json({ message: "Invalid question index" });

    const prompt = `
      You are a strict technical interviewer.
      Evaluate this answer and return ONLY JSON in this format:
      {
        "score": number (0-10),
        "strengths": "short text",
        "weaknesses": "short text",
        "improvement": "short suggestion"
      }
      Answer:
      ${answer}

      DO NOT RETURN ANY EXTRA TEXT OR COMMENTS.
    `;

    const response = await axios.post("http://localhost:11434/api/generate", {
      model: "phi",
      prompt,
      stream: false,
      options: { num_predict: 150 }
    });

    let aiFeedback;

    // Try parsing JSON directly
    try {
      aiFeedback = JSON.parse(response.data.response.trim());
    } catch (err) {
      // Fallback: extract JSON from any text
      const jsonMatch = response.data.response.match(/{[\s\S]*}/);
      if (jsonMatch) {
        aiFeedback = JSON.parse(jsonMatch[0]);
      } else {
        // If AI completely failed, store raw response
        aiFeedback = {
          score: 0,
          strengths: "AI response could not be parsed",
          weaknesses: response.data.response,
          improvement: "Check AI output format"
        };
      }
    }

    // Save answer, feedback, score
    questionObj.answer = answer;
    questionObj.feedback = aiFeedback;
    questionObj.score = aiFeedback.score;

    // Update totalScore
    interview.totalScore = interview.questions.reduce((acc, q) => acc + (q.score || 0), 0);

    await interview.save();

    res.json({
      questionIndex,
      feedback: aiFeedback,
      totalScore: interview.totalScore
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};


// GET INTERVIEW SUMMARY
exports.getSummary = async (req, res) => {
  try {
    const { interviewId } = req.params;

    const interview = await Interview.findById(interviewId);
    if (!interview) return res.status(404).json({ message: "Interview not found" });

    const averageScore =
      interview.questions.length > 0
        ? (interview.totalScore / interview.questions.length).toFixed(2)
        : 0;

    res.json({
      interviewId: interview._id,
      role: interview.role,
      experienceLevel: interview.experienceLevel,
      totalQuestions: interview.questions.length,
      totalScore: interview.totalScore,
      averageScore,
      questions: interview.questions.map(q => ({
        question: q.question,
        answer: q.answer,
        feedback: q.feedback,
        score: q.score
      }))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};