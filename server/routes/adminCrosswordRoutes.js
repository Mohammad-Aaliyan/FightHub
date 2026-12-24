
const express = require("express");

const {
  createCrossword,
  getCrosswords,
  updateCrossword,
  publishCrossword,
  closeCrossword,
  resetCrosswordTimer,
  reopenCrossword
} = require("../controllers/crosswordController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const {
  requireAdminVerification
} = require("../middleware/adminVerificationMiddleware");

const router = express.Router();

router.use(protect, adminOnly, requireAdminVerification);

router.get("/", getCrosswords);
router.post("/", createCrossword);
router.patch("/:crosswordId", updateCrossword);
router.patch("/:crosswordId/publish", publishCrossword);
router.patch("/:crosswordId/close", closeCrossword);
router.patch("/:crosswordId/reopen", reopenCrossword);
router.patch("/:crosswordId/reset-timer", resetCrosswordTimer);

module.exports = router;
