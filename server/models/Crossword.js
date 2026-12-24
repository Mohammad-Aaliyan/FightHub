
const mongoose = require("mongoose");

const crosswordEntrySchema = new mongoose.Schema(
  {
    number: {
      type: Number,
      required: true
    },
    direction: {
      type: String,
      enum: ["across", "down"],
      required: true
    },
    row: {
      type: Number,
      required: true,
      min: 0
    },
    col: {
      type: Number,
      required: true,
      min: 0
    },
    clue: {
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
    points: {
      type: Number,
      default: 10,
      min: 1
    }
  },
  { _id: true }
);

const crosswordSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      default: "Christmas Crossword"
    },
    description: {
      type: String,
      trim: true,
      default: ""
    },
    rows: {
      type: Number,
      required: true,
      min: 5,
      max: 25
    },
    cols: {
      type: Number,
      required: true,
      min: 5,
      max: 25
    },
    entries: {
      type: [crosswordEntrySchema],
      validate: {
        validator: (entries) => entries.length > 0,
        message: "A crossword must contain at least one clue."
      }
    },
    status: {
      type: String,
      enum: ["draft", "live", "closed"],
      default: "draft"
    },
    timeLimitSeconds: {
      type: Number,
      default: 1800,
      min: 60
    },
    startedAt: {
      type: Date,
      default: null
    },
    closedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Crossword", crosswordSchema);
