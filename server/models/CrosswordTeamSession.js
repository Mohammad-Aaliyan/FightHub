
const mongoose = require("mongoose");

const assignedTrickQuestionSchema = new mongoose.Schema(
  {
    entryId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    question: {
      type: String,
      required: true,
      trim: true
    },
    answer: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    options: {
      type: [String],
      default: []
    }
  },
  { _id: false }
);

const crosswordTeamSessionSchema = new mongoose.Schema(
  {
    competition: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "CrosswordCompetition",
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
    assignedTrickQuestions: {
      type: [assignedTrickQuestionSchema],
      default: []
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    completedAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ["active", "completed", "expired"],
      default: "active"
    }
  },
  { timestamps: true }
);

crosswordTeamSessionSchema.index(
  { competition: 1, user: 1 },
  { unique: true }
);

crosswordTeamSessionSchema.index(
  { competition: 1, team: 1, crossword: 1 },
  { unique: true }
);

crosswordTeamSessionSchema.index(
  { competition: 1, team: 1 }
);

module.exports = mongoose.model(
  "CrosswordTeamSession",
  crosswordTeamSessionSchema
);
