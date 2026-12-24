
const mongoose = require("mongoose");

const crosswordScoreAdjustmentSchema = new mongoose.Schema(
  {
    competition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CrosswordCompetition",
      required: true
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true
    },
    adjustedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    points: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isFinite,
        message: "Points must be a valid number."
      }
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
    }
  },
  { timestamps: true }
);

crosswordScoreAdjustmentSchema.index({
  competition: 1,
  team: 1,
  createdAt: -1
});

module.exports = mongoose.model(
  "CrosswordScoreAdjustment",
  crosswordScoreAdjustmentSchema
);
