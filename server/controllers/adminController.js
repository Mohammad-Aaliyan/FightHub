
const mongoose = require("mongoose");
const User = require("../models/User");
const Team = require("../models/Team");
const jwt = require("jsonwebtoken");

const normalizeUsername = (username) => {
  if (typeof username !== "string") return "";
  return username.trim().replace(/^@/, "").toLowerCase();
};

const isValidUsername = (username) =>
  username.length >= 2 && username.length <= 32;

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const populateTeam = (query) =>
  query
    .populate("captain", "discordUsername")
    .populate("members", "discordUsername");

exports.getOverview = async (req, res) => {
  try {
    const teams = await populateTeam(
      Team.find().sort({ createdAt: -1 })
    );

    const participants = await User.find({ role: "user" })
      .populate("team", "name")
      .select("discordUsername team isActive createdAt")
      .sort({ discordUsername: 1 });

    const unassigned = participants.filter(
      (participant) => !participant.team
    );

    return res.status(200).json({
      success: true,
      overview: {
        totalParticipants: participants.length,
        totalTeams: teams.length,
        unassignedParticipants: unassigned.length,
        teams,
        participants,
        unassigned
      }
    });
  } catch (error) {
    console.error("Admin overview error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load admin overview."
    });
  }
};

exports.addParticipant = async (req, res) => {
  try {
    const username = normalizeUsername(req.body.discordUsername);

    if (!isValidUsername(username)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid Discord username."
      });
    }

    const existingUser = await User.findOne({
      discordUsername: username
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This participant has already been added."
      });
    }

    const participant = await User.create({
      discordUsername: username,
      role: "user",
      isActive: true
    });

    return res.status(201).json({
      success: true,
      message: "Participant added successfully.",
      participant: {
        id: participant._id,
        discordUsername: participant.discordUsername
      }
    });
  } catch (error) {
    console.error("Add participant error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This Discord username already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to add participant."
    });
  }
};

exports.createTeam = async (req, res) => {
  let createdTeam = null;

  try {
    const { name, members, captainUsername } = req.body;

    const teamName = typeof name === "string" ? name.trim() : "";

    if (teamName.length < 2 || teamName.length > 24) {
      return res.status(400).json({
        success: false,
        message: "Team name must be between 2 and 24 characters."
      });
    }

    if (!Array.isArray(members) || members.length < 3 || members.length > 5) {
      return res.status(400).json({
        success: false,
        message: "A team must have between 3 and 5 participants."
      });
    }

    const usernames = members.map((member) => {
      if (typeof member === "string") {
        return normalizeUsername(member);
      }

      if (member && typeof member === "object") {
        return normalizeUsername(
          member.discordUsername || member.username
        );
      }

      return "";
    });

    const captain = normalizeUsername(captainUsername);

    if (usernames.some((username) => !isValidUsername(username))) {
      return res.status(400).json({
        success: false,
        message: "One or more Discord usernames are invalid."
      });
    }

    if (!isValidUsername(captain)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid team captain."
      });
    }

    if (new Set(usernames).size !== usernames.length) {
      return res.status(400).json({
        success: false,
        message: "A participant cannot appear more than once in a team."
      });
    }

    if (!usernames.includes(captain)) {
      return res.status(400).json({
        success: false,
        message: "The captain must be one of the team members."
      });
    }

    const existingTeam = await Team.findOne({
      name: {
        $regex: `^${escapeRegex(teamName)}$`,
        $options: "i"
      }
    });

    if (existingTeam) {
      return res.status(409).json({
        success: false,
        message: `The team name "${teamName}" is already in use.`
      });
    }

    const users = await User.find({
      discordUsername: { $in: usernames },
      role: "user",
      isActive: true
    });

    if (users.length !== usernames.length) {
      const found = new Set(
        users.map((user) => user.discordUsername)
      );

      const missing = usernames.filter(
        (username) => !found.has(username)
      );

      return res.status(400).json({
        success: false,
        message: `Add these participants first: ${missing.map((username) => `@${username}`).join(", ")}`
      });
    }

    const alreadyAssigned = users.filter((user) => user.team);

    if (alreadyAssigned.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Already assigned to a team: ${alreadyAssigned
          .map((user) => `@${user.discordUsername}`)
          .join(", ")}`
      });
    }

    const captainUser = users.find(
      (user) => user.discordUsername === captain
    );

    if (!captainUser) {
      return res.status(400).json({
        success: false,
        message: "The selected captain could not be found."
      });
    }

    createdTeam = await Team.create({
      name: teamName,
      captain: captainUser._id,
      members: users.map((user) => user._id),
      score: 0,
      isLocked: false
    });

    const assignmentResult = await User.updateMany(
      {
        _id: { $in: users.map((user) => user._id) },
        role: "user",
        isActive: true,
        team: null
      },
      {
        $set: {
          team: createdTeam._id
        }
      }
    );

    const assignedCount =
      assignmentResult.modifiedCount ??
      assignmentResult.nModified ??
      0;

    if (assignedCount !== users.length) {
      await User.updateMany(
        { team: createdTeam._id },
        { $set: { team: null } }
      );

      await Team.findByIdAndDelete(createdTeam._id);
      createdTeam = null;

      return res.status(409).json({
        success: false,
        message: "Some participants could not be assigned. Refresh the participant list and try again."
      });
    }

    const populatedTeam = await populateTeam(
      Team.findById(createdTeam._id)
    );

    return res.status(201).json({
      success: true,
      message: "Team created and participants assigned successfully.",
      team: populatedTeam
    });
  } catch (error) {
    console.error("Create team error:", {
      message: error.message,
      code: error.code,
      keyPattern: error.keyPattern,
      keyValue: error.keyValue
    });

    if (createdTeam) {
      try {
        await User.updateMany(
          { team: createdTeam._id },
          { $set: { team: null } }
        );

        await Team.findByIdAndDelete(createdTeam._id);
      } catch (rollbackError) {
        console.error("Team creation rollback error:", rollbackError);
      }
    }

    if (error.code === 11000) {
      const duplicateField = Object.keys(
        error.keyPattern || {}
      )[0];

      if (duplicateField === "name") {
        return res.status(409).json({
          success: false,
          message: "A team with this name already exists."
        });
      }

      return res.status(409).json({
        success: false,
        message: `Duplicate database value detected in "${duplicateField || "unknown field"}". Check the backend logs.`
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to create team."
    });
  }
};

exports.updateParticipantTeam = async (req, res) => {
  try {
    const { participantId } = req.params;
    const { teamId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(participantId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid participant ID."
      });
    }

    if (
      teamId !== null &&
      (typeof teamId !== "string" ||
        !mongoose.Types.ObjectId.isValid(teamId))
    ) {
      return res.status(400).json({
        success: false,
        message: "Select a valid team."
      });
    }

    const participant = await User.findOne({
      _id: participantId,
      role: "user",
      isActive: true
    });

    if (!participant) {
      return res.status(404).json({
        success: false,
        message: "Participant not found."
      });
    }

    const oldTeam = participant.team
      ? await Team.findById(participant.team)
      : null;

    const newTeam = teamId
      ? await Team.findById(teamId)
      : null;

    if (teamId && !newTeam) {
      return res.status(404).json({
        success: false,
        message: "Target team not found."
      });
    }

    if (oldTeam && oldTeam.isLocked) {
      return res.status(403).json({
        success: false,
        message: "The participant's current team is locked."
      });
    }

    if (newTeam && newTeam.isLocked) {
      return res.status(403).json({
        success: false,
        message: "The target team is locked."
      });
    }

    if (oldTeam && newTeam && oldTeam._id.equals(newTeam._id)) {
      return res.status(409).json({
        success: false,
        message: "Participant is already in this team."
      });
    }

    if (
      newTeam &&
      newTeam.members.length >= 5 &&
      !newTeam.members.some((id) => id.equals(participant._id))
    ) {
      return res.status(409).json({
        success: false,
        message: "This team already has 5 participants."
      });
    }

    if (oldTeam && oldTeam.members.length <= 1 && !newTeam) {
      return res.status(409).json({
        success: false,
        message: "You cannot remove the last member of a team."
      });
    }

    const oldMembers = oldTeam ? [...oldTeam.members] : null;
    const oldCaptain = oldTeam ? oldTeam.captain : null;
    const newMembers = newTeam ? [...newTeam.members] : null;
    const newCaptain = newTeam ? newTeam.captain : null;

    try {
      if (newTeam) {
        newTeam.members.addToSet(participant._id);
        await newTeam.save();
      }

      if (oldTeam) {
        oldTeam.members = oldTeam.members.filter(
          (memberId) => !memberId.equals(participant._id)
        );

        if (oldTeam.captain?.equals(participant._id)) {
          oldTeam.captain = oldTeam.members[0];
        }

        await oldTeam.save();
      }

      const updatedParticipant = await User.findOneAndUpdate(
        {
          _id: participant._id,
          team: participant.team || null
        },
        {
          $set: {
            team: newTeam ? newTeam._id : null
          }
        },
        {
          new: true,
          runValidators: true
        }
      ).populate("team", "name");

      if (!updatedParticipant) {
        throw new Error("PARTICIPANT_ASSIGNMENT_CHANGED");
      }

      return res.status(200).json({
        success: true,
        message: !newTeam
          ? "Participant removed from their team."
          : oldTeam
            ? "Participant moved to the new team."
            : "Participant assigned to the team.",
        participant: updatedParticipant
      });
    } catch (updateError) {
      console.error("Participant assignment rollback:", updateError);

      if (oldTeam) {
        await Team.findByIdAndUpdate(oldTeam._id, {
          $set: {
            members: oldMembers,
            captain: oldCaptain
          }
        });
      }

      if (newTeam) {
        await Team.findByIdAndUpdate(newTeam._id, {
          $set: {
            members: newMembers,
            captain: newCaptain
          }
        });
      }

      throw updateError;
    }
  } catch (error) {
    console.error("Update participant team error:", error);

    if (error.message === "PARTICIPANT_ASSIGNMENT_CHANGED") {
      return res.status(409).json({
        success: false,
        message: "This participant's team assignment changed. Refresh and try again."
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to update participant assignment."
    });
  }
};

exports.changeTeamCaptain = async (req, res) => {
  try {
    const { teamId } = req.params;
    const username = normalizeUsername(req.body.captainUsername);

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID."
      });
    }

    if (!isValidUsername(username)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid Discord username."
      });
    }

    const team = await Team.findById(teamId);

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found."
      });
    }

    if (team.isLocked) {
      return res.status(403).json({
        success: false,
        message: "Unlock this team before changing its captain."
      });
    }

    const participant = await User.findOne({
      discordUsername: username,
      role: "user",
      isActive: true,
      team: team._id
    });

    if (
      !participant ||
      !team.members.some((memberId) => memberId.equals(participant._id))
    ) {
      return res.status(400).json({
        success: false,
        message: "The selected participant is not a member of this team."
      });
    }

    team.captain = participant._id;
    await team.save();

    const updatedTeam = await populateTeam(
      Team.findById(teamId)
    );

    return res.status(200).json({
      success: true,
      message: `@${username} is now the team captain.`,
      team: updatedTeam
    });
  } catch (error) {
    console.error("Change captain error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to change team captain."
    });
  }
};

exports.setTeamLock = async (req, res) => {
  try {
    const { teamId } = req.params;
    const { locked } = req.body;

    if (!mongoose.Types.ObjectId.isValid(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID."
      });
    }

    if (typeof locked !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "A valid lock status is required."
      });
    }

    const team = await Team.findByIdAndUpdate(
      teamId,
      { $set: { isLocked: locked } },
      { new: true, runValidators: true }
    );

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: locked
        ? "Team assignments locked."
        : "Team assignments unlocked.",
      team
    });
  } catch (error) {
    console.error("Team lock error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to update team lock."
    });
  }
};

exports.verifyAdminAccess = async (req, res) => {
  try {
    const { accessCode } = req.body;

    if (!process.env.ADMIN_ACCESS_CODE) {
      return res.status(500).json({
        success: false,
        message: "Admin access code is not configured."
      });
    }

    if (
      typeof accessCode !== "string" ||
      accessCode !== process.env.ADMIN_ACCESS_CODE
    ) {
      return res.status(403).json({
        success: false,
        message: "Incorrect admin access code."
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "JWT secret is not configured."
      });
    }

    const token = jwt.sign(
      {
        id: req.user._id.toString(),
        adminAccess: true
      },
      process.env.JWT_SECRET,
      { expiresIn: "30m" }
    );

    res.cookie("fighthub_admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/api/admin",
      maxAge: 30 * 60 * 1000
    });

    return res.status(200).json({
      success: true,
      message: "Admin access verified."
    });
  } catch (error) {
    console.error("Admin verification error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to verify admin access."
    });
  }
};

exports.wipeDatabase = async (req, res) => {
  try {
    if (
      !req.user ||
      req.user.role !== "admin" ||
      !req.user.isActive
    ) {
      return res.status(403).json({
        success: false,
        message: "Only active administrators can wipe the database."
      });
    }

    if (req.body.confirmation !== "WIPE DATABASE") {
      return res.status(400).json({
        success: false,
        message: 'Type "WIPE DATABASE" to confirm this operation.'
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: "Database connection is unavailable."
      });
    }

    const currentAdmin = await User.findOne({
      _id: req.user._id,
      role: "admin",
      isActive: true
    });

    if (!currentAdmin) {
      return res.status(403).json({
        success: false,
        message: "Your administrator account could not be verified."
      });
    }

    const adminCount = await User.countDocuments({
      role: "admin"
    });

    if (adminCount < 1) {
      return res.status(403).json({
        success: false,
        message: "Database wipe cancelled because no administrator accounts exist."
      });
    }

    const database = mongoose.connection.db;
    const userCollectionName = User.collection.collectionName;

    const collections = await database
      .listCollections({}, { nameOnly: true })
      .toArray();

    const results = {
      preservedAdmins: adminCount,
      deletedUsers: 0,
      clearedCollections: [],
      deletedDocuments: 0
    };

    for (const collection of collections) {
      const collectionName = collection.name;

      if (
        collectionName.startsWith("system.") ||
        collection.type === "view"
      ) {
        continue;
      }

      if (collectionName === userCollectionName) {
        const deletion = await User.deleteMany({
          role: { $ne: "admin" }
        });

        results.deletedUsers =
          deletion.deletedCount || 0;

        results.deletedDocuments += results.deletedUsers;

        continue;
      }

      const deletion = await database
        .collection(collectionName)
        .deleteMany({});

      const deletedCount = deletion.deletedCount || 0;

      results.deletedDocuments += deletedCount;

      results.clearedCollections.push({
        collection: collectionName,
        deletedDocuments: deletedCount
      });
    }

    const remainingAdmins = await User.countDocuments({
      role: "admin"
    });

    if (remainingAdmins !== adminCount) {
      throw new Error(
        "Administrator account verification failed after the wipe."
      );
    }

    console.log("DATABASE WIPE COMPLETED", {
      performedBy: currentAdmin.discordUsername,
      preservedAdmins: remainingAdmins,
      deletedUsers: results.deletedUsers,
      deletedDocuments: results.deletedDocuments
    });

    return res.status(200).json({
      success: true,
      message: "Database wiped successfully. All administrator accounts were preserved.",
      results: {
        ...results,
        preservedAdmins: remainingAdmins
      }
    });
  } catch (error) {
    console.error("Database wipe error:", error);

    return res.status(500).json({
      success: false,
      message: "Database wipe failed. Check the server logs. Some collections may already have been cleared.",
      error: error.message
    });
  }
};
