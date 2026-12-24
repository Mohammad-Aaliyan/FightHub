
const User = require("../models/User");
const jwt = require("jsonwebtoken");

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

const createToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const sendUser = (res, user) => {
  const token = createToken(user._id);

  res.cookie("fighthub_token", token, cookieOptions);

  return res.status(200).json({
    success: true,
    user: {
      id: user._id,
      discordUsername: user.discordUsername,
      role: user.role,
      team: user.team
    }
  });
};

exports.enter = async (req, res) => {
  try {
    const { discordUsername } = req.body;

    if (!discordUsername || typeof discordUsername !== "string") {
      return res.status(400).json({
        success: false,
        message: "Enter your Discord username."
      });
    }

    const username = discordUsername
      .trim()
      .replace(/^@/, "")
      .toLowerCase();

    if (username.length < 2 || username.length > 32) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid Discord username."
      });
    }

    const user = await User.findOne({
      discordUsername: username,
      isActive: true
    });

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "Your Discord username is not on the participant list. Check your username or contact event staff."
      });
    }

    return sendUser(res, user);
  } catch (error) {
    console.error("Participant entry error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to access the event right now."
    });
  }
};

exports.getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      discordUsername: req.user.discordUsername,
      role: req.user.role,
      team: req.user.team
    }
  });
};

exports.logout = (req, res) => {
  res.clearCookie("fighthub_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/"
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully"
  });
};
