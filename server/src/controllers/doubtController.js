const Doubt = require("../models/Doubt");
const { classifyTopic } = require("../services/topicClassifier");
const { findBestSimilar } = require("../services/similarityService");
const { generateAnswer } = require("../services/answerService");
const { isOpenAIConfigured } = require("../services/openaiClient");

const MAX_QUESTION_LENGTH = 4000;

const askDoubt = async (req, res, next) => {
  try {
    const { question } = req.body;
    if (!question || !question.trim()) {
      return res.status(400).json({ message: "question is required" });
    }
    const trimmedQuestion = question.trim();
    if (trimmedQuestion.length > MAX_QUESTION_LENGTH) {
      return res.status(400).json({
        message: `question must be at most ${MAX_QUESTION_LENGTH} characters`,
      });
    }

    const { topic, keywords } = classifyTopic(trimmedQuestion);
    const previousDoubts = await Doubt.find({ user: req.user._id }).sort({
      createdAt: -1,
    });

    // With OpenAI: reuse old answers only if REUSE_PAST_ANSWERS=true (saves cost but can feel "wrong").
    // Without OpenAI: always try memory reuse (original behavior).
    const openai = isOpenAIConfigured();
    const tryReuse = !openai || process.env.REUSE_PAST_ANSWERS === "true";

    let similar = null;
    if (tryReuse) {
      similar = await findBestSimilar(trimmedQuestion, previousDoubts);
    }

    let answer;
    let answerSource = "offline";
    let aiWarning = null;

    if (similar) {
      answer = similar.doubt.answer;
      answerSource = "reused";
    } else {
      const result = await generateAnswer(trimmedQuestion, topic);
      answer = result.text;
      answerSource = result.source;
      if (result.errorMessage) {
        aiWarning = `AI could not run (${result.errorMessage}). Showing offline fallback. If you use Groq, set GROQ_API_KEY (it overrides OpenAI). Otherwise check OpenAI billing or remove the exhausted key.`;
      }
    }

    const doubt = await Doubt.create({
      user: req.user._id,
      question: trimmedQuestion,
      answer,
      topic,
      keywords,
    });

    return res.status(201).json({
      doubt,
      reusedFromPast: Boolean(similar),
      answerSource,
      aiWarning,
      similarDoubt: similar
        ? {
            id: similar.doubt._id,
            question: similar.doubt.question,
            score: similar.score,
          }
        : null,
    });
  } catch (error) {
    return next(error);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const { topic, search, dateFrom, dateTo, page = 1, limit = 10 } = req.query;

    const filter = { user: req.user._id };
    if (topic) filter.topic = topic;
    if (search) filter.question = { $regex: search, $options: "i" };
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const pageNum = Math.max(1, Math.min(1000, Number(page) || 1));
    const limitNum = Math.max(1, Math.min(50, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;
    const [doubts, total] = await Promise.all([
      Doubt.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Doubt.countDocuments(filter),
    ]);

    return res.json({
      total,
      page: pageNum,
      limit: limitNum,
      doubts,
    });
  } catch (error) {
    return next(error);
  }
};

const toggleBookmark = async (req, res, next) => {
  try {
    const doubt = await Doubt.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!doubt) return res.status(404).json({ message: "Doubt not found" });

    doubt.isBookmarked = !doubt.isBookmarked;
    await doubt.save();

    return res.json({ doubt });
  } catch (error) {
    return next(error);
  }
};

const getBookmarks = async (req, res, next) => {
  try {
    const doubts = await Doubt.find({
      user: req.user._id,
      isBookmarked: true,
    }).sort({ createdAt: -1 });

    return res.json({ doubts });
  } catch (error) {
    return next(error);
  }
};

const getSuggestions = async (req, res, next) => {
  try {
    const { question } = req.query;
    const userDoubts = await Doubt.find({ user: req.user._id }).sort({
      createdAt: -1,
    });

    const related = question
      ? userDoubts
          .filter((d) => d.question.toLowerCase() !== String(question).toLowerCase())
          .slice(0, 20)
      : [];

    const frequencyByTopic = await Doubt.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: "$topic", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    return res.json({
      relatedQuestions: related.map((d) => ({
        id: d._id,
        question: d.question,
        topic: d.topic,
      })),
      frequentlyAskedTopics: frequencyByTopic.map((item) => ({
        topic: item._id,
        count: item.count,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  askDoubt,
  getHistory,
  toggleBookmark,
  getBookmarks,
  getSuggestions,
};
