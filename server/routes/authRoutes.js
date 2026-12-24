
const express = require("express");
const {
  enter,
  getMe,
  logout
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/enter", enter);
router.get("/me", protect, getMe);
router.post("/logout", logout);

module.exports = router;
