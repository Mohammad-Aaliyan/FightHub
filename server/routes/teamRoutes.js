
const express = require("express");
const { getMyTeam } = require("../controllers/teamController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);
router.get("/my-team", getMyTeam);

module.exports = router;
