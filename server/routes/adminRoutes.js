
const express = require("express");

const {
  getOverview,
  addParticipant,
  createTeam,
  setTeamLock,
  verifyAdminAccess,
  updateParticipantTeam,
  changeTeamCaptain,
  wipeDatabase
} = require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");
const {
  requireAdminVerification
} = require("../middleware/adminVerificationMiddleware");

const router = express.Router();

router.use(protect, adminOnly);

router.post("/verify", verifyAdminAccess);

router.use(requireAdminVerification);

router.get("/overview", getOverview);

router.post("/participants", addParticipant);

router.patch(
  "/participants/:participantId/team",
  updateParticipantTeam
);

router.post("/teams", createTeam);

router.patch(
  "/teams/:teamId/captain",
  changeTeamCaptain
);

router.patch("/teams/:teamId/lock", setTeamLock);

router.delete("/database", wipeDatabase);

module.exports = router;
