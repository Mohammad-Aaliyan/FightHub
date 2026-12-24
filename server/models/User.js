
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    discordUsername: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 32
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
