
const mongoose = require("mongoose");

const CrosswordCompetition = require("../models/CrosswordCompetition");
const CrosswordTeamSession = require("../models/CrosswordTeamSession");
const CrosswordTrickQuestion = require("../models/CrosswordTrickQuestion");
const CrosswordSubmission = require("../models/CrosswordSubmission");
const CrosswordPenalty = require("../models/CrosswordPenalty");
const CrosswordScoreAdjustment = require("../models/CrosswordScoreAdjustment");
const Crossword = require("../models/Crossword");
const Team = require("../models/Team");
const User = require("../models/User");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const normalizeAnswer = (value) =>
  String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

const shuffle = (items) => {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

const validatePuzzleIds = async (puzzleIds) => {
  if (!Array.isArray(puzzleIds) || puzzleIds.length === 0) {
    return {
      valid: false,
      message: "Select at least one crossword puzzle."
    };
  }

  const ids = puzzleIds.map(String);

  if (ids.some((id) => !isValidId(id))) {
    return {
      valid: false,
      message: "One or more crossword IDs are invalid."
    };
  }

  const uniqueIds = [...new Set(ids)];

  if (uniqueIds.length !== ids.length) {
    return {
      valid: false,
      message: "A crossword cannot be added more than once."
    };
  }

  const puzzles = await Crossword.find({
    _id: { $in: uniqueIds }
  });

  if (puzzles.length !== uniqueIds.length) {
    return {
      valid: false,
      message: "One or more selected crossword puzzles were not found."
    };
  }

  return {
    valid: true,
    puzzles
  };
};

const getEligibleTeams = async () => {
  const teams = await Team.find().select("_id name members");

  const result = [];

  for (const team of teams) {
    const memberIds = [
      ...new Set((team.members || []).map(String))
    ];

    if (memberIds.length === 0) {
      continue;
    }

    const members = await User.find({
      _id: { $in: memberIds },
      team: team._id,
      isActive: true
    }).select("_id discordUsername");

    if (members.length > 0) {
      result.push({
        team,
        members
      });
    }
  }

  return result;
};

const getTrickQuestionsForPuzzle = async (
  crossword,
  requiredCount
) => {
  if (requiredCount === 0) {
    return {
      valid: true,
      questions: []
    };
  }

  const questions = await CrosswordTrickQuestion.find({
    crossword: crossword._id,
    isActive: true
  });

  const validEntries = new Map(
    (crossword.entries || []).map((entry) => [
      String(entry._id),
      entry
    ])
  );

  const grouped = new Map();

  for (const question of questions) {
    const entryId = String(question.entry);
    const entry = validEntries.get(entryId);

    if (!entry || !question.answer || !question.question) {
      continue;
    }

    const trickAnswer = normalizeAnswer(question.answer);
    const gridAnswer = normalizeAnswer(entry.answer);

    if (!trickAnswer || trickAnswer !== gridAnswer) {
      continue;
    }

    if (!grouped.has(entryId)) {
      grouped.set(entryId, []);
    }

    grouped.get(entryId).push(question);
  }

  const eligibleEntries = shuffle([...grouped.entries()]);

  if (eligibleEntries.length < requiredCount) {
    return {
      valid: false,
      questions: [],
      message:
        `The crossword "${crossword.title}" needs at least ${requiredCount} active trick questions linked to different entries, with answers matching their grid entries. Currently, only ${eligibleEntries.length} valid entries are available.`
    };
  }

  const assignedQuestions = eligibleEntries
    .slice(0, requiredCount)
    .map(([entryId, variants]) => {
      const selected = shuffle(variants)[0];
      const entry = validEntries.get(entryId);

      const correctAnswer = String(entry.answer)
        .trim()
        .toUpperCase();

      let options = (selected.options || [])
        .map((option) => String(option).trim().toUpperCase())
        .filter(Boolean);

      options = [...new Set(options)];

      if (!options.includes(correctAnswer)) {
        options.push(correctAnswer);
      }

      options = shuffle(options);

      return {
        entryId,
        question: String(selected.question).trim(),
        answer: correctAnswer,
        options
      };
    });

  return {
    valid: true,
    questions: assignedQuestions
  };
};

const getCompetitionOrError = async (competitionId) => {
  if (!isValidId(competitionId)) {
    return {
      error: {
        status: 400,
        message: "Invalid competition ID."
      }
    };
  }

  const competition = await CrosswordCompetition.findById(
    competitionId
  );

  if (!competition) {
    return {
      error: {
        status: 404,
        message: "Competition not found."
      }
    };
  }

  return { competition };
};

exports.createCompetition = async (req, res) => {
  try {
    const {
      title,
      description,
      puzzles,
      trickQuestionsPerPlayer,
      timeLimitSeconds
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({
        success: false,
        message: "Competition title is required."
      });
    }

    const validation = await validatePuzzleIds(puzzles);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message
      });
    }

    const trickCount = Number(trickQuestionsPerPlayer ?? 3);
    const timeLimit = Number(timeLimitSeconds ?? 1800);

    if (
      !Number.isInteger(trickCount) ||
      trickCount < 0 ||
      trickCount > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Trick questions per player must be between 0 and 20."
      });
    }

    if (
      !Number.isInteger(timeLimit) ||
      timeLimit < 60 ||
      timeLimit > 7200
    ) {
      return res.status(400).json({
        success: false,
        message: "Time limit must be between 60 and 7200 seconds."
      });
    }

    const competition = await CrosswordCompetition.create({
      title: String(title).trim(),
      description: String(description || "").trim(),
      puzzles: validation.puzzles.map((puzzle) => puzzle._id),
      trickQuestionsPerPlayer: trickCount,
      timeLimitSeconds: timeLimit,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Competition created successfully.",
      competition
    });
  } catch (error) {
    console.error("Create competition error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create the competition."
    });
  }
};

exports.getCompetitions = async (req, res) => {
  try {
    const competitions = await CrosswordCompetition.find()
      .populate("puzzles", "title rows cols")
      .populate("createdBy", "discordUsername")
      .sort({ createdAt: -1 });

    const competitionIds = competitions.map(
      (competition) => competition._id
    );

    const sessionCounts = await CrosswordTeamSession.aggregate([
      {
        $match: {
          competition: { $in: competitionIds }
        }
      },
      {
        $group: {
          _id: "$competition",
          assignedPlayers: { $sum: 1 },
          completedPlayers: {
            $sum: {
              $cond: [
                { $eq: ["$status", "completed"] },
                1,
                0
              ]
            }
          },
          expiredPlayers: {
            $sum: {
              $cond: [
                { $eq: ["$status", "expired"] },
                1,
                0
              ]
            }
          }
        }
      }
    ]);

    const countMap = new Map(
      sessionCounts.map((item) => [
        String(item._id),
        item
      ])
    );

    return res.status(200).json({
      success: true,
      competitions: competitions.map((competition) => {
        const counts = countMap.get(String(competition._id));

        return {
          ...competition.toObject(),
          statistics: {
            assignedPlayers: counts?.assignedPlayers || 0,
            completedPlayers: counts?.completedPlayers || 0,
            expiredPlayers: counts?.expiredPlayers || 0
          }
        };
      })
    });
  } catch (error) {
    console.error("Get competitions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load competitions."
    });
  }
};

exports.updateCompetition = async (req, res) => {
  try {
    const result = await getCompetitionOrError(
      req.params.competitionId
    );

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message
      });
    }

    const { competition } = result;

    if (competition.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft competitions can be edited."
      });
    }

    const {
      title,
      description,
      puzzles,
      trickQuestionsPerPlayer,
      timeLimitSeconds
    } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({
          success: false,
          message: "Competition title cannot be empty."
        });
      }

      competition.title = String(title).trim();
    }

    if (description !== undefined) {
      competition.description = String(description).trim();
    }

    if (puzzles !== undefined) {
      const validation = await validatePuzzleIds(puzzles);

      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: validation.message
        });
      }

      competition.puzzles = validation.puzzles.map(
        (puzzle) => puzzle._id
      );
    }

    if (trickQuestionsPerPlayer !== undefined) {
      const count = Number(trickQuestionsPerPlayer);

      if (
        !Number.isInteger(count) ||
        count < 0 ||
        count > 20
      ) {
        return res.status(400).json({
          success: false,
          message: "Trick questions per player must be between 0 and 20."
        });
      }

      competition.trickQuestionsPerPlayer = count;
    }

    if (timeLimitSeconds !== undefined) {
      const timeLimit = Number(timeLimitSeconds);

      if (
        !Number.isInteger(timeLimit) ||
        timeLimit < 60 ||
        timeLimit > 7200
      ) {
        return res.status(400).json({
          success: false,
          message: "Time limit must be between 60 and 7200 seconds."
        });
      }

      competition.timeLimitSeconds = timeLimit;
    }

    await competition.save();

    return res.status(200).json({
      success: true,
      message: "Competition updated successfully.",
      competition
    });
  } catch (error) {
    console.error("Update competition error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update the competition."
    });
  }
};

exports.startCompetition = async (req, res) => {
  let claimedCompetitionId = null;
  let claimedStartedAt = null;

  try {
    const result = await getCompetitionOrError(
      req.params.competitionId
    );

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message
      });
    }

    const competition = await CrosswordCompetition.findById(
      result.competition._id
    ).populate("puzzles");

    if (competition.status !== "draft") {
      return res.status(400).json({
        success: false,
        message: "Only draft competitions can be started."
      });
    }

    if (!competition.puzzles?.length) {
      return res.status(400).json({
        success: false,
        message: "Add crossword puzzles before starting."
      });
    }

    const teams = await getEligibleTeams();

    if (!teams.length) {
      return res.status(400).json({
        success: false,
        message: "There are no teams with active members."
      });
    }

    const puzzlePool = competition.puzzles;

    for (const { team, members } of teams) {
      if (puzzlePool.length < members.length) {
        return res.status(400).json({
          success: false,
          message:
            `Team "${team.name}" has ${members.length} active players, but only ${puzzlePool.length} unique puzzles are available.`
        });
      }
    }

    const existingSessions = await CrosswordTeamSession.countDocuments({
      competition: competition._id
    });

    if (existingSessions > 0) {
      return res.status(409).json({
        success: false,
        message: "This competition already has player assignments."
      });
    }

    const sessionsToCreate = [];

    for (const { team, members } of teams) {
      const assignedPuzzles = shuffle(puzzlePool).slice(
        0,
        members.length
      );

      const shuffledMembers = shuffle(members);

      for (let index = 0; index < shuffledMembers.length; index++) {
        const user = shuffledMembers[index];
        const puzzle = assignedPuzzles[index];

        const trickResult = await getTrickQuestionsForPuzzle(
          puzzle,
          competition.trickQuestionsPerPlayer
        );

        if (!trickResult.valid) {
          return res.status(400).json({
            success: false,
            message:
              `Cannot start competition: ${team.name} / ${user.discordUsername}. ${trickResult.message}`
          });
        }

        sessionsToCreate.push({
          competition: competition._id,
          crossword: puzzle._id,
          team: team._id,
          user: user._id,
          assignedTrickQuestions: trickResult.questions,
          startedAt: new Date(),
          status: "active"
        });
      }
    }

    const startedAt = new Date();

    const claimedCompetition = await CrosswordCompetition.findOneAndUpdate(
      {
        _id: competition._id,
        status: "draft"
      },
      {
        $set: {
          status: "live",
          startedAt,
          closedAt: null
        }
      },
      { new: true }
    );

    if (!claimedCompetition) {
      return res.status(409).json({
        success: false,
        message: "Another request changed this competition. Refresh and try again."
      });
    }

    claimedCompetitionId = competition._id;
    claimedStartedAt = startedAt;

    for (const session of sessionsToCreate) {
      session.startedAt = startedAt;
    }

    await CrosswordTeamSession.insertMany(
      sessionsToCreate,
      { ordered: true }
    );

    return res.status(200).json({
      success: true,
      message: "Competition started and unique puzzles assigned.",
      competition: claimedCompetition,
      assignedPlayers: sessionsToCreate.length,
      assignedTeams: teams.length
    });
  } catch (error) {
    console.error("Start competition error:", error);

    if (claimedCompetitionId && claimedStartedAt) {
      await CrosswordTeamSession.deleteMany({
        competition: claimedCompetitionId
      });

      await CrosswordCompetition.findOneAndUpdate(
        {
          _id: claimedCompetitionId,
          status: "live",
          startedAt: claimedStartedAt
        },
        {
          $set: {
            status: "draft",
            startedAt: null,
            closedAt: null
          }
        }
      );
    }

    return res.status(500).json({
      success: false,
      message: "Unable to start the competition. Check the server logs."
    });
  }
};

exports.closeCompetition = async (req, res) => {
  try {
    const result = await getCompetitionOrError(
      req.params.competitionId
    );

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message
      });
    }

    const competition = await CrosswordCompetition.findOneAndUpdate(
      {
        _id: result.competition._id,
        status: "live"
      },
      {
        $set: {
          status: "closed",
          closedAt: new Date()
        }
      },
      { new: true }
    );

    if (!competition) {
      return res.status(400).json({
        success: false,
        message: "This competition is not live."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Competition closed successfully.",
      competition
    });
  } catch (error) {
    console.error("Close competition error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to close the competition."
    });
  }
};

exports.reopenCompetition = async (req, res) => {
  try {
    const result = await getCompetitionOrError(
      req.params.competitionId
    );

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message
      });
    }

    const competition = await CrosswordCompetition.findOneAndUpdate(
      {
        _id: result.competition._id,
        status: "closed"
      },
      {
        $set: {
          status: "live",
          startedAt: new Date(),
          closedAt: null
        }
      },
      { new: true }
    );

    if (!competition) {
      return res.status(400).json({
        success: false,
        message: "This competition is not closed."
      });
    }

    const sessions = await CrosswordTeamSession.find({
      competition: competition._id
    }).populate("crossword", "entries");

    const updates = [];

    for (const session of sessions) {
      const solvedCount = await CrosswordSubmission.countDocuments({
        session: session._id,
        isCorrect: true
      });

      const totalEntries = session.crossword?.entries?.length || 0;

      if (totalEntries > 0 && solvedCount >= totalEntries) {
        updates.push(
          CrosswordTeamSession.updateOne(
            { _id: session._id },
            {
              $set: {
                status: "completed",
                completedAt: session.completedAt || new Date()
              }
            }
          )
        );
      } else {
        updates.push(
          CrosswordTeamSession.updateOne(
            { _id: session._id },
            {
              $set: {
                status: "active",
                startedAt: new Date(),
                completedAt: null
              }
            }
          )
        );
      }
    }

    await Promise.all(updates);

    return res.status(200).json({
      success: true,
      message: "Competition reopened. Existing answers and progress were preserved.",
      competition
    });
  } catch (error) {
    console.error("Reopen competition error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reopen the competition.",
      error: process.env.NODE_ENV === "development"
        ? error.message
        : undefined
    });
  }
};

exports.getCompetitionDetails = async (req, res) => {
  try {
    const result = await getCompetitionOrError(
      req.params.competitionId
    );

    if (result.error) {
      return res.status(result.error.status).json({
        success: false,
        message: result.error.message
      });
    }

    const competition = result.competition;

    const sessions = await CrosswordTeamSession.find({
      competition: competition._id
    })
      .populate("user", "discordUsername")
      .populate("team", "name")
      .populate("crossword", "title rows cols entries")
      .sort({ createdAt: 1 });

    const sessionIds = sessions.map((session) => session._id);

    const [submissions, penalties] = await Promise.all([
      CrosswordSubmission.find({
        competition: competition._id,
        session: { $in: sessionIds }
      })
        .populate("submittedBy", "discordUsername")
        .sort({ createdAt: -1 }),

      CrosswordPenalty.find({
        competition: competition._id,
        session: { $in: sessionIds }
      })
        .populate("user", "discordUsername")
        .sort({ createdAt: -1 })
    ]);

    const submissionMap = new Map();
    const penaltyMap = new Map();

    for (const submission of submissions) {
      const key = String(submission.session);

      if (!submissionMap.has(key)) {
        submissionMap.set(key, []);
      }

      submissionMap.get(key).push(submission);
    }

    for (const penalty of penalties) {
      const key = String(penalty.session);

      if (!penaltyMap.has(key)) {
        penaltyMap.set(key, []);
      }

      penaltyMap.get(key).push(penalty);
    }

    const players = sessions.map((session) => {
      const playerSubmissions =
        submissionMap.get(String(session._id)) || [];

      const playerPenalties =
        penaltyMap.get(String(session._id)) || [];

      const pointsEarned = playerSubmissions
        .filter((item) => item.isCorrect)
        .reduce(
          (total, item) => total + item.pointsAwarded,
          0
        );

      const penaltiesTotal = playerPenalties.reduce(
        (total, item) => total + item.pointsDeducted,
        0
      );

      return {
        sessionId: session._id,
        player: session.user,
        team: session.team,
        crossword: session.crossword
          ? {
              id: session.crossword._id,
              title: session.crossword.title
            }
          : null,
        status: session.status,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        trickQuestionsAssigned:
          session.assignedTrickQuestions.length,
        solvedCount: playerSubmissions.filter(
          (item) => item.isCorrect
        ).length,
        totalEntries: session.crossword?.entries?.length || 0,
        pointsEarned,
        penalties: penaltiesTotal,
        netPoints: pointsEarned - penaltiesTotal,
        submissions: playerSubmissions,
        penaltyEvents: playerPenalties
      };
    });

    const teamMap = new Map();

    for (const player of players) {
      const teamId = String(player.team?._id || "");

      if (!teamId) {
        continue;
      }

      if (!teamMap.has(teamId)) {
        teamMap.set(teamId, {
          teamId,
          teamName: player.team.name,
          playerCount: 0,
          pointsEarned: 0,
          penalties: 0,
          score: 0,
          players: []
        });
      }

      const team = teamMap.get(teamId);

      team.playerCount++;
      team.pointsEarned += player.pointsEarned;
      team.penalties += player.penalties;
      team.score += player.netPoints;
      team.players.push(player);
    }

    const teams = [...teamMap.values()].sort(
      (a, b) => b.score - a.score
    );

    return res.status(200).json({
      success: true,
      competition,
      statistics: {
        assignedPlayers: players.length,
        completedPlayers: players.filter(
          (player) => player.status === "completed"
        ).length,
        expiredPlayers: players.filter(
          (player) => player.status === "expired"
        ).length,
        activePlayers: players.filter(
          (player) => player.status === "active"
        ).length,
        totalPointsEarned: players.reduce(
          (total, player) => total + player.pointsEarned,
          0
        ),
        totalPenalties: players.reduce(
          (total, player) => total + player.penalties,
          0
        )
      },
      teams,
      players
    });
  } catch (error) {
    console.error("Get competition details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load competition details."
    });
  }
};

exports.adjustTeamScore = async (req, res) => {
  try {
    const { teamId, points, reason } = req.body;
    const { competitionId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(competitionId) ||
      !mongoose.Types.ObjectId.isValid(teamId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid competition or team."
      });
    }

    const numericPoints = Number(points);

    if (
      points === "" ||
      points === null ||
      points === undefined ||
      !Number.isFinite(numericPoints) ||
      numericPoints === 0 ||
      Math.abs(numericPoints) > 100000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid non-zero score adjustment."
      });
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 300
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a reason of up to 300 characters."
      });
    }

    const competition = await CrosswordCompetition.findById(
      competitionId
    );

    if (!competition) {
      return res.status(404).json({
        success: false,
        message: "Competition not found."
      });
    }

    const team = await Team.findById(teamId);

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found."
      });
    }

    const hasSession = await CrosswordTeamSession.exists({
      competition: competitionId,
      team: teamId
    });

    if (!hasSession) {
      return res.status(400).json({
        success: false,
        message: "This team is not assigned to the competition."
      });
    }

    const adjustment = await CrosswordScoreAdjustment.create({
      competition: competitionId,
      team: teamId,
      adjustedBy: req.user._id,
      points: numericPoints,
      reason: reason.trim()
    });

    const scoreService = require("../services/crosswordScoreService");

    const totals = await scoreService.getTeamCompetitionScore(
      competition._id,
      team._id
    );

    return res.status(201).json({
      success: true,
      message: "Team score adjusted successfully.",
      adjustment,
      team: {
        id: team._id,
        name: team.name,
        ...totals
      }
    });
  } catch (error) {
    console.error("Adjust team score error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to adjust the team score."
    });
  }
};
