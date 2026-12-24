
const mongoose = require("mongoose");

const crosswordTrickQuestionSchema = new mongoose.Schema(
  {
    crossword: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Crossword",
      required: true
    },
    entry: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300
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
    },
    isActive: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

crosswordTrickQuestionSchema.index({
  crossword: 1,
  entry: 1,
  isActive: 1
});

module.exports = mongoose.model(
  "CrosswordTrickQuestion",
  crosswordTrickQuestionSchema
);
