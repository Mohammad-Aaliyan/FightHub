
const mongoose = require("mongoose");

const crosswordSubmissionSchema = new mongoose.Schema(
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
    entry: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    answer: {
      type: String,
      required: true
    },
    pointsAwarded: {
      type: Number,
      default: 0
    },
    isCorrect: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

crosswordSubmissionSchema.index(
  { session: 1, entry: 1 },
  { unique: true }
);

crosswordSubmissionSchema.index({
  competition: 1,
  team: 1
});

crosswordSubmissionSchema.index({
  competition: 1,
  submittedBy: 1
});

module.exports = mongoose.model(
  "CrosswordSubmission",
  crosswordSubmissionSchema
);
