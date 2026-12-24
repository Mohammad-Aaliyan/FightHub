
const express = require("express");

const {
  getActiveCrossword,
  submitCrosswordAnswer,
  getCrosswordLeaderboard,
  applyCrosswordPenalty
} = require("../controllers/crosswordPlayerController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/active", getActiveCrossword);
router.post("/submit", submitCrosswordAnswer);
router.post("/penalty", applyCrosswordPenalty);
router.get("/leaderboard", getCrosswordLeaderboard);

module.exports = router;
