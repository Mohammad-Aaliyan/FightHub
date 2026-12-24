
const mongoose = require("mongoose");

const crosswordCompetitionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    puzzles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Crossword",
        required: true
      }
    ],
    trickQuestionsPerPlayer: {
      type: Number,
      default: 3,
      min: 0,
      max: 20
    },
    timeLimitSeconds: {
      type: Number,
      default: 1800,
      min: 60,
      max: 7200
    },
    status: {
      type: String,
      enum: ["draft", "live", "closed"],
      default: "draft"
    },
    startedAt: {
      type: Date,
      default: null
    },
    closedAt: {
      type: Date,
      default: null
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

crosswordCompetitionSchema.index({ status: 1, startedAt: -1 });

module.exports = mongoose.model(
  "CrosswordCompetition",
  crosswordCompetitionSchema
);
