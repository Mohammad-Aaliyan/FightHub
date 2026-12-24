
const mongoose = require("mongoose");
const Crossword = require("../models/Crossword");
const CrosswordSubmission = require("../models/CrosswordSubmission");
const CrosswordTeamSession = require("../models/CrosswordTeamSession");
const Team = require("../models/Team");
const CrosswordPenalty = require("../models/CrosswordPenalty");

const normalizeAnswer = (answer) => {
  return String(answer || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
};

const isValidId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

const validatePuzzle = (rows, cols, entries, timeLimitSeconds) => {
  if (!Number.isInteger(rows) || rows < 5 || rows > 25) {
    return "Grid rows must be between 5 and 25.";
  }

  if (!Number.isInteger(cols) || cols < 5 || cols > 25) {
    return "Grid columns must be between 5 and 25.";
  }

  if (!Array.isArray(entries) || entries.length === 0) {
    return "Add at least one crossword clue.";
  }

  if (entries.length > 100) {
    return "A crossword cannot contain more than 100 clues.";
  }

  if (
    !Number.isInteger(timeLimitSeconds) ||
    timeLimitSeconds < 60 ||
    timeLimitSeconds > 7200
  ) {
    return "Time limit must be between 60 and 7200 seconds.";
  }

  const occupiedCells = new Map();
  const clueStarts = new Set();

  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];

    if (!entry || typeof entry !== "object") {
      return `Clue ${index + 1} is invalid.`;
    }

    const answer = normalizeAnswer(entry.answer);

    if (!answer) {
      return `Clue ${index + 1} needs a valid answer.`;
    }

    if (!Number.isInteger(entry.number) || entry.number < 1) {
      return `Clue ${index + 1} needs a valid clue number.`;
    }

    if (!["across", "down"].includes(entry.direction)) {
      return `Clue ${index + 1} has an invalid direction.`;
    }

    if (
      !Number.isInteger(entry.row) ||
      !Number.isInteger(entry.col) ||
      entry.row < 0 ||
      entry.col < 0 ||
      entry.row >= rows ||
      entry.col >= cols
    ) {
      return `Clue ${index + 1} has invalid grid coordinates.`;
    }

    if (!entry.clue || !String(entry.clue).trim()) {
      return `Clue ${index + 1} needs a description.`;
    }

    if (String(entry.clue).trim().length > 300) {
      return `Clue ${index + 1} is too long.`;
    }

    if (
      entry.points !== undefined &&
      (!Number.isInteger(entry.points) || entry.points < 1 || entry.points > 1000)
    ) {
      return `Clue ${index + 1} must award between 1 and 1000 points.`;
    }

    const endRow =
      entry.row + (entry.direction === "down" ? answer.length - 1 : 0);

    const endCol =
      entry.col + (entry.direction === "across" ? answer.length - 1 : 0);

    if (endRow >= rows || endCol >= cols) {
      return `Clue ${entry.number} extends outside the crossword grid.`;
    }

    const startKey = `${entry.direction}-${entry.row}-${entry.col}`;

    if (clueStarts.has(startKey)) {
      return `Two ${entry.direction} clues cannot start in the same cell.`;
    }

    clueStarts.add(startKey);

    for (let i = 0; i < answer.length; i++) {
      const row = entry.row + (entry.direction === "down" ? i : 0);
      const col = entry.col + (entry.direction === "across" ? i : 0);

      const cellKey = `${row}-${col}`;
      const existingLetter = occupiedCells.get(cellKey);
      const currentLetter = answer[i];

      if (existingLetter && existingLetter !== currentLetter) {
        return `Clue ${entry.number} conflicts with another answer at row ${row + 1}, column ${col + 1}.`;
      }

      occupiedCells.set(cellKey, currentLetter);
    }
  }

  return null;
};

const formatEntries = (entries) => {
  return entries.map((entry) => ({
    number: entry.number,
    direction: entry.direction,
    row: entry.row,
    col: entry.col,
    clue: String(entry.clue).trim(),
    answer: normalizeAnswer(entry.answer),
    points: entry.points || 10
  }));
};

const publicPuzzle = (crossword, submissions = [], includeAnswers = false) => {
  const solvedEntries = new Set(
    submissions
      .filter((submission) => submission.isCorrect)
      .map((submission) => String(submission.entry))
  );

  return {
    id: crossword._id,
    title: crossword.title,
    description: crossword.description,
    rows: crossword.rows,
    cols: crossword.cols,
    status: crossword.status,
    timeLimitSeconds: crossword.timeLimitSeconds,
    startedAt: crossword.startedAt,
    closedAt: crossword.closedAt,
    entries: crossword.entries.map((entry) => {
      const solved = solvedEntries.has(String(entry._id));

      const result = {
        id: entry._id,
        number: entry.number,
        direction: entry.direction,
        row: entry.row,
        col: entry.col,
        clue: entry.clue,
        points: entry.points,
        length: normalizeAnswer(entry.answer).length,
        solved
      };

      if (includeAnswers || solved) {
        result.solution = normalizeAnswer(entry.answer);
      }

      return result;
    })
  };
};

const getVerifiedTeam = async (user) => {
  if (!user || !user.team) {
    return null;
  }

  const team = await Team.findById(user.team);

  if (!team) {
    return null;
  }

  const isMember = team.members.some(
    (memberId) => String(memberId) === String(user._id)
  );

  return isMember ? team : null;
};

const getLiveCrossword = async () => {
  return Crossword.findOne({ status: "live" }).sort({ startedAt: -1 });
};

const getRemainingSeconds = (crossword) => {
  if (!crossword.startedAt) {
    return 0;
  }

  const elapsedSeconds = Math.floor(
    (Date.now() - new Date(crossword.startedAt).getTime()) / 1000
  );

  return Math.max(0, crossword.timeLimitSeconds - elapsedSeconds);
};

const isDuplicateError = (error) => {
  return error && error.code === 11000;
};

exports.createCrossword = async (req, res) => {
  try {
    const {
      title,
      description = "",
      rows,
      cols,
      entries,
      timeLimitSeconds = 1800
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: "Enter a crossword title."
      });
    }

    if (String(title).trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Crossword title cannot exceed 100 characters."
      });
    }

    const validationError = validatePuzzle(
      rows,
      cols,
      entries,
      timeLimitSeconds
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const crossword = await Crossword.create({
      title: String(title).trim(),
      description: String(description).trim(),
      rows,
      cols,
      entries: formatEntries(entries),
      timeLimitSeconds,
      status: "draft"
    });

    return res.status(201).json({
      success: true,
      message: "Crossword draft created successfully.",
      crossword: publicPuzzle(crossword, [], true)
    });
  } catch (error) {
    console.error("Create crossword error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to create crossword."
    });
  }
};

exports.getCrosswords = async (req, res) => {
  try {
    const crosswords = await Crossword.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      crosswords: crosswords.map((crossword) =>
        publicPuzzle(crossword, [], true)
      )
    });
  } catch (error) {
    console.error("Get crosswords error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load crosswords."
    });
  }
};

exports.updateCrossword = async (req, res) => {
  try {
    const { crosswordId } = req.params;

    if (!isValidId(crosswordId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crossword ID."
      });
    }

    const crossword = await Crossword.findById(crosswordId);

    if (!crossword) {
      return res.status(404).json({
        success: false,
        message: "Crossword not found."
      });
    }

    if (crossword.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft crosswords can be edited."
      });
    }

    const {
      title,
      description,
      rows,
      cols,
      entries,
      timeLimitSeconds
    } = req.body;

    const updatedRows = rows !== undefined ? rows : crossword.rows;
    const updatedCols = cols !== undefined ? cols : crossword.cols;
    const updatedEntries = entries !== undefined ? entries : crossword.entries;
    const updatedTimeLimit =
      timeLimitSeconds !== undefined
        ? timeLimitSeconds
        : crossword.timeLimitSeconds;

    const validationError = validatePuzzle(
      updatedRows,
      updatedCols,
      updatedEntries,
      updatedTimeLimit
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({
          success: false,
          message: "Crossword title cannot be empty."
        });
      }

      if (String(title).trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: "Crossword title cannot exceed 100 characters."
        });
      }

      crossword.title = String(title).trim();
    }

    if (description !== undefined) {
      crossword.description = String(description).trim();
    }

    crossword.rows = updatedRows;
    crossword.cols = updatedCols;
    crossword.entries = formatEntries(updatedEntries);
    crossword.timeLimitSeconds = updatedTimeLimit;

    await crossword.save();

    return res.status(200).json({
      success: true,
      message: "Crossword draft updated successfully.",
      crossword: publicPuzzle(crossword, [], true)
    });
  } catch (error) {
    console.error("Update crossword error:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Unable to update crossword."
    });
  }
};

exports.publishCrossword = async (req, res) => {
  try {
    const { crosswordId } = req.params;

    if (!isValidId(crosswordId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crossword ID."
      });
    }

    const crossword = await Crossword.findById(crosswordId);

    if (!crossword) {
      return res.status(404).json({
        success: false,
        message: "Crossword not found."
      });
    }

    if (crossword.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft crosswords can be published."
      });
    }

    const validationError = validatePuzzle(
      crossword.rows,
      crossword.cols,
      crossword.entries,
      crossword.timeLimitSeconds
    );

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const activeCrossword = await getLiveCrossword();

    if (activeCrossword) {
      return res.status(409).json({
        success: false,
        message: "Close the currently active crossword before publishing another."
      });
    }

    crossword.status = "live";
    crossword.startedAt = new Date();
    crossword.closedAt = null;

    await crossword.save();

    return res.status(200).json({
      success: true,
      message: "Christmas Crossword is now live."
    });
  } catch (error) {
    console.error("Publish crossword error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to publish crossword."
    });
  }
};

exports.closeCrossword = async (req, res) => {
  try {
    const { crosswordId } = req.params;

    if (!isValidId(crosswordId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crossword ID."
      });
    }

    const crossword = await Crossword.findById(crosswordId);

    if (!crossword) {
      return res.status(404).json({
        success: false,
        message: "Crossword not found."
      });
    }

    if (crossword.status !== "live") {
      return res.status(400).json({
        success: false,
        message: "This crossword is not currently live."
      });
    }

    crossword.status = "closed";
    crossword.closedAt = new Date();

    await crossword.save();

    return res.status(200).json({
      success: true,
      message: "Christmas Crossword has been closed."
    });
  } catch (error) {
    console.error("Close crossword error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to close crossword."
    });
  }
};

exports.getActiveCrossword = async (req, res) => {
  try {
    const team = await getVerifiedTeam(req.user);

    if (!team) {
      return res.status(403).json({
        success: false,
        message: "Your team assignment could not be verified."
      });
    }

    const crossword = await getLiveCrossword();

    if (!crossword) {
      return res.status(200).json({
        success: true,
        active: false,
        message: "There is no active crossword right now."
      });
    }

    const submissions = await CrosswordSubmission.find({
      crossword: crossword._id,
      team: team._id,
      isCorrect: true
    }).select("entry isCorrect");

    return res.status(200).json({
      success: true,
      active: true,
      team: {
        id: team._id,
        name: team.name,
        score: team.score || 0
      },
      remainingSeconds: getRemainingSeconds(crossword),
      puzzle: publicPuzzle(crossword, submissions)
    });
  } catch (error) {
    console.error("Get active crossword error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load the crossword."
    });
  }
};

exports.submitCrosswordAnswer = async (req, res) => {
  try {
    const { entryId, answer } = req.body;

    if (
      !entryId ||
      typeof entryId !== "string" ||
      !isValidId(entryId) ||
      typeof answer !== "string" ||
      !answer.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Select a clue and enter a valid answer."
      });
    }

    const team = await getVerifiedTeam(req.user);

    if (!team) {
      return res.status(403).json({
        success: false,
        message: "Your team assignment could not be verified."
      });
    }

    const crossword = await getLiveCrossword();

    if (!crossword) {
      return res.status(400).json({
        success: false,
        message: "The crossword is not currently active."
      });
    }

    if (getRemainingSeconds(crossword) <= 0) {
      return res.status(400).json({
        success: false,
        message: "The crossword time limit has expired."
      });
    }

    const entry = crossword.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Crossword clue not found."
      });
    }

    const existingSubmission = await CrosswordSubmission.findOne({
      crossword: crossword._id,
      team: team._id,
      entry: entry._id,
      isCorrect: true
    });

    if (existingSubmission) {
      return res.status(409).json({
        success: false,
        message: "Your team has already solved this clue."
      });
    }

    const submittedAnswer = normalizeAnswer(answer);
    const correctAnswer = normalizeAnswer(entry.answer);

    if (!submittedAnswer) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid answer."
      });
    }

    if (submittedAnswer !== correctAnswer) {
      return res.status(200).json({
        success: true,
        correct: false,
        message: "That answer is not correct. Try again."
      });
    }

    await CrosswordSubmission.create({
      crossword: crossword._id,
      team: team._id,
      entry: entry._id,
      submittedBy: req.user._id,
      answer: submittedAnswer,
      pointsAwarded: entry.points,
      isCorrect: true
    });

    const scoreUpdate = await Team.updateOne(
      { _id: team._id },
      { $inc: { score: entry.points } }
    );

    if (!scoreUpdate.modifiedCount && !scoreUpdate.nModified) {
      console.error("Crossword score update did not modify a team:", {
        teamId: String(team._id),
        crosswordId: String(crossword._id),
        entryId: String(entry._id)
      });

      return res.status(500).json({
        success: false,
        message: "Your answer was saved, but the team score could not be updated. Contact an administrator."
      });
    }

    const updatedTeam = await Team.findById(team._id).select("name score");

    const solvedCount = await CrosswordSubmission.countDocuments({
      crossword: crossword._id,
      team: team._id,
      isCorrect: true
    });

    return res.status(200).json({
      success: true,
      correct: true,
      message: `Correct answer! Your team earned ${entry.points} points.`,
      pointsAwarded: entry.points,
      team: updatedTeam,
      solvedCount,
      totalEntries: crossword.entries.length,
      solvedEntry: {
        id: entry._id,
        solution: correctAnswer
      }
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: "Your team has already solved this clue."
      });
    }

    console.error("Submit crossword answer error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your answer."
    });
  }
};

exports.getCrosswordLeaderboard = async (req, res) => {
  try {
    const teams = await Team.find()
      .select("name score")
      .sort({ score: -1, name: 1 });

    return res.status(200).json({
      success: true,
      leaderboard: teams.map((team, index) => ({
        rank: index + 1,
        teamId: team._id,
        teamName: team.name,
        score: team.score || 0
      }))
    });
  } catch (error) {
    console.error("Crossword leaderboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load the leaderboard."
    });
  }
};

exports.applyCrosswordPenalty = async (req, res) => {
  try {
    const { eventId } = req.body;

    if (
      typeof eventId !== "string" ||
      !eventId.trim() ||
      eventId.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid penalty event."
      });
    }

    const team = await getVerifiedTeam(req.user);

    if (!team) {
      return res.status(403).json({
        success: false,
        message: "Your team assignment could not be verified."
      });
    }

    const crossword = await getLiveCrossword();

    if (!crossword || !crossword.startedAt) {
      return res.status(410).json({
        success: false,
        eventEnded: true,
        message: "The crossword is no longer active."
      });
    }

    if (getRemainingSeconds(crossword) <= 0) {
      return res.status(410).json({
        success: false,
        eventEnded: true,
        message: "The crossword time has expired. No penalty was applied."
      });
    }

    const existingPenalty = await CrosswordPenalty.findOne({
      crossword: crossword._id,
      team: team._id,
      eventId: eventId.trim()
    });

    if (existingPenalty) {
      return res.status(409).json({
        success: false,
        message: "This penalty has already been applied."
      });
    }

    await CrosswordPenalty.create({
      crossword: crossword._id,
      team: team._id,
      user: req.user._id,
      eventId: eventId.trim(),
      pointsDeducted: 30,
      reason: "Left the crossword page"
    });

    const updatedTeam = await Team.findByIdAndUpdate(
      team._id,
      { $inc: { score: -30 } },
      { new: true }
    ).select("name score");

    if (!updatedTeam) {
      console.error("Penalty recorded but team score could not be updated:", {
        teamId: String(team._id),
        crosswordId: String(crossword._id),
        eventId
      });

      return res.status(500).json({
        success: false,
        message: "The penalty was recorded, but the team score could not be updated. Contact an administrator."
      });
    }

    return res.status(200).json({
      success: true,
      message: "30 points deducted from your team.",
      pointsDeducted: 30,
      teamScore: updatedTeam.score
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return res.status(409).json({
        success: false,
        message: "This penalty has already been applied."
      });
    }

    console.error("Crossword penalty error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to apply the penalty."
    });
  }
};
exports.resetCrosswordTimer = async (req, res) => {
  try {
    const { crosswordId } = req.params;

    if (!isValidId(crosswordId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crossword ID."
      });
    }

    const crossword = await Crossword.findById(crosswordId);

    if (!crossword) {
      return res.status(404).json({
        success: false,
        message: "Crossword not found."
      });
    }

    if (crossword.status !== "live") {
      return res.status(400).json({
        success: false,
        message: "Only an active crossword timer can be reset."
      });
    }

    crossword.startedAt = new Date();

    await crossword.save();

    return res.status(200).json({
      success: true,
      message: "Crossword timer has been reset successfully.",
      remainingSeconds: crossword.timeLimitSeconds,
      startedAt: crossword.startedAt
    });
  } catch (error) {
    console.error("Reset crossword timer error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset the crossword timer."
    });
  }
};
exports.reopenCrossword = async (req, res) => {
  try {
    const { crosswordId } = req.params;

    if (!isValidId(crosswordId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crossword ID."
      });
    }

    const crossword = await Crossword.findById(crosswordId);

    if (!crossword) {
      return res.status(404).json({
        success: false,
        message: "Crossword not found."
      });
    }

    if (crossword.status !== "closed") {
      return res.status(400).json({
        success: false,
        message: "Only closed crosswords can be reopened."
      });
    }

    const activeCrossword = await getLiveCrossword();

    if (activeCrossword) {
      return res.status(409).json({
        success: false,
        message: "Close the currently active crossword before reopening another."
      });
    }

    crossword.status = "live";
    crossword.startedAt = new Date();
    crossword.closedAt = null;

    await crossword.save();

    return res.status(200).json({
      success: true,
      message: "Crossword reopened successfully with a fresh timer.",
      remainingSeconds: crossword.timeLimitSeconds
    });
  } catch (error) {
    console.error("Reopen crossword error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reopen the crossword."
    });
  }
};