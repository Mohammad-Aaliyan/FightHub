
const express = require("express");

const {
  createCompetition,
  getCompetitions,
  getCompetitionDetails,
  updateCompetition,
  startCompetition,
  closeCompetition,
  reopenCompetition,
  adjustTeamScore
} = require("../controllers/crosswordCompetitionController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const {
  requireAdminVerification
} = require("../middleware/adminVerificationMiddleware");

const router = express.Router();

router.use(protect, adminOnly, requireAdminVerification);

router.get("/", getCompetitions);
router.get("/:competitionId", getCompetitionDetails);

router.post("/", createCompetition);
router.post("/:competitionId/adjust-score", adjustTeamScore);

router.patch("/:competitionId", updateCompetition);
router.patch("/:competitionId/start", startCompetition);
router.patch("/:competitionId/close", closeCompetition);
router.patch("/:competitionId/reopen", reopenCompetition);

module.exports = router;
