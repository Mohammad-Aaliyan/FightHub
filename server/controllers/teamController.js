
const User = require("../models/User");
const Team = require("../models/Team");

exports.getMyTeam = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user || !user.team) {
      return res.status(200).json({
        success: true,
        team: null,
        message: "Your team has not been assigned yet."
      });
    }

    const team = await Team.findById(user.team)
      .populate("captain", "discordUsername")
      .populate("members", "discordUsername");

    if (!team) {
      return res.status(200).json({
        success: true,
        team: null
      });
    }

    return res.status(200).json({
      success: true,
      team: {
        id: team._id,
        name: team.name,
        captain: team.captain,
        members: team.members,
        memberCount: team.members.length
      }
    });
  } catch (error) {
    console.error("Team lookup error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to load your assigned team."
    });
  }
};
