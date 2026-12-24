
const express = require("express");

const {
  createTrickQuestion,
  getTrickQuestions,
  updateTrickQuestion,
  deleteTrickQuestion
} = require("../controllers/crosswordTrickQuestionController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const {
  requireAdminVerification
} = require("../middleware/adminVerificationMiddleware");

const router = express.Router();

router.use(protect, adminOnly, requireAdminVerification);

router.get("/", getTrickQuestions);
router.post("/", createTrickQuestion);
router.patch("/:questionId", updateTrickQuestion);
router.delete("/:questionId", deleteTrickQuestion);

module.exports = router;
