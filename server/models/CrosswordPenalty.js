
const mongoose = require("mongoose");

const crosswordPenaltySchema = new mongoose.Schema(
  {
    competition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CrosswordCompetition",
      required: true
    },
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CrosswordTeamSession",
      required: true
    },
    crossword: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Crossword",
      required: true
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    eventId: {
      type: String,
      required: true,
      trim: true
    },
    pointsDeducted: {
      type: Number,
      default: 30,
      min: 0
    },
    reason: {
      type: String,
      default: "Left the crossword page",
      trim: true
    }
  },
  { timestamps: true }
);

crosswordPenaltySchema.index(
  { session: 1, eventId: 1 },
  { unique: true }
);

crosswordPenaltySchema.index({
  competition: 1,
  team: 1
});

crosswordPenaltySchema.index({
  competition: 1,
  user: 1
});

module.exports = mongoose.model(
  "CrosswordPenalty",
  crosswordPenaltySchema
);
