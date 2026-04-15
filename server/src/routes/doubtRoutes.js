const express = require("express");
const {
  askDoubt,
  getHistory,
  toggleBookmark,
  getBookmarks,
  getSuggestions,
} = require("../controllers/doubtController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.post("/ask", askDoubt);
router.get("/history", getHistory);
router.get("/bookmarks", getBookmarks);
router.patch("/:id/bookmark", toggleBookmark);
router.get("/suggestions", getSuggestions);

module.exports = router;
