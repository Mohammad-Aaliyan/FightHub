
const mongoose = require("mongoose");

const CrosswordCompetition = require("../models/CrosswordCompetition");
const CrosswordTeamSession = require("../models/CrosswordTeamSession");
const CrosswordSubmission = require("../models/CrosswordSubmission");
const CrosswordPenalty = require("../models/CrosswordPenalty");
const CrosswordScoreAdjustment = require("../models/CrosswordScoreAdjustment");
const Team = require("../models/Team");
const User = require("../models/User");

const {
  getTeamCompetitionScore
} = require("../services/crosswordScoreService");

const isValidId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

const normalizeAnswer = (answer) => {
  return String(answer || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
};

const getPlayerSession = async (userId, activeOnly = false) => {
  const query = { user: userId };

  if (activeOnly) {
    query.status = "active";
  }

  return CrosswordTeamSession.findOne(query)
    .sort({ startedAt: -1, createdAt: -1 })
    .populate("competition")
    .populate("crossword")
    .populate("team");
};

const getRemainingSeconds = (session, competition) => {
  if (
    session.status !== "active" ||
    competition.status !== "live"
  ) {
    return 0;
  }

  const elapsed = Math.floor(
    (Date.now() - new Date(session.startedAt).getTime()) / 1000
  );

  return Math.max(0, competition.timeLimitSeconds - elapsed);
};

const getTeamSummary = async (competitionId, teamId) => {
  const team = await Team.findById(teamId).select("name");

  if (!team) {
    return null;
  }

  const totals = await getTeamCompetitionScore(
    competitionId,
    teamId
  );

  return {
    id: team._id,
    name: team.name,
    ...totals
  };
};

const getAssignedTrickQuestion = (session, entryId) => {
  return (session.assignedTrickQuestions || []).find(
    (item) => String(item.entryId) === String(entryId)
  );
};

const getEntryCorrectAnswer = (session, entry) => {
  const assignedQuestion = getAssignedTrickQuestion(
    session,
    entry._id
  );

  return normalizeAnswer(
    assignedQuestion?.answer || entry.answer
  );
};

const formatPlayerPuzzle = (crossword, session, submissions) => {
  const solvedEntries = new Map(
    submissions.map((submission) => [
      String(submission.entry),
      submission
    ])
  );

  const trickQuestions = new Map(
    (session.assignedTrickQuestions || []).map((item) => [
      String(item.entryId),
      item
    ])
  );

  return {
    id: crossword._id,
    title: crossword.title,
    description: crossword.description,
    rows: crossword.rows,
    cols: crossword.cols,
    entries: crossword.entries.map((entry) => {
      const assignedQuestion = trickQuestions.get(
        String(entry._id)
      );

      const submission = solvedEntries.get(
        String(entry._id)
      );

      const correctAnswer = assignedQuestion?.answer
        ? normalizeAnswer(assignedQuestion.answer)
        : normalizeAnswer(entry.answer);

      return {
        id: entry._id,
        number: entry.number,
        direction: entry.direction,
        row: entry.row,
        col: entry.col,
        length: correctAnswer.length,
        clue:
          assignedQuestion?.question ||
          entry.clue,
        options: assignedQuestion?.options || [],
        points: entry.points,
        isSolved: Boolean(submission),
        ...(submission
          ? {
              solution: normalizeAnswer(
                submission.answer || correctAnswer
              )
            }
          : {})
      };
    })
  };
};

exports.getActiveCrossword = async (req, res) => {
  try {
    const session = await getPlayerSession(req.user._id);

    if (
      !session ||
      !session.competition ||
      !session.crossword ||
      !session.team
    ) {
      return res.status(200).json({
        success: true,
        competition: null,
        session: null,
        puzzle: null,
        message: "You do not currently have a crossword assignment."
      });
    }

    const competition = session.competition;

    let remainingSeconds = getRemainingSeconds(
      session,
      competition
    );

    if (
      session.status === "active" &&
      competition.status === "live" &&
      remainingSeconds <= 0
    ) {
      session.status = "expired";
      await session.save();
      remainingSeconds = 0;
    }

    const [submissions, penalties, team] = await Promise.all([
      CrosswordSubmission.find({
        session: session._id,
        isCorrect: true
      }).select("entry pointsAwarded answer"),

      CrosswordPenalty.find({
        session: session._id
      }).select("pointsDeducted"),

      getTeamSummary(
        competition._id,
        session.team._id
      )
    ]);

    const personalPoints = submissions.reduce(
      (total, item) => total + item.pointsAwarded,
      0
    );

    const personalPenalties = penalties.reduce(
      (total, item) => total + item.pointsDeducted,
      0
    );

    const totalEntries = session.crossword.entries.length;
    const solvedCount = submissions.length;

    return res.status(200).json({
      success: true,
      competition: {
        id: competition._id,
        title: competition.title,
        status: competition.status,
        timeLimitSeconds: competition.timeLimitSeconds
      },
      session: {
        id: session._id,
        status: session.status,
        startedAt: session.startedAt,
        completedAt: session.completedAt
      },
      puzzle: formatPlayerPuzzle(
        session.crossword,
        session,
        submissions
      ),
      remainingSeconds,
      canSubmit:
        competition.status === "live" &&
        session.status === "active" &&
        remainingSeconds > 0,
      personal: {
        solvedCount,
        totalEntries,
        pointsEarned: personalPoints,
        penalties: personalPenalties,
        score: personalPoints - personalPenalties
      },
      team
    });
  } catch (error) {
    console.error("Get player crossword error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your crossword."
    });
  }
};

exports.submitCrosswordAnswer = async (req, res) => {
  try {
    const { entryId, answer } = req.body;

    if (!isValidId(entryId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid crossword entry."
      });
    }

    if (
      typeof answer !== "string" ||
      !answer.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter an answer."
      });
    }

    const session = await getPlayerSession(
      req.user._id,
      true
    );

    if (
      !session ||
      !session.competition ||
      !session.crossword ||
      !session.team
    ) {
      return res.status(404).json({
        success: false,
        message: "You do not have an active crossword assignment."
      });
    }

    if (session.competition.status !== "live") {
      return res.status(400).json({
        success: false,
        message: "The competition is not active."
      });
    }

    const remainingSeconds = getRemainingSeconds(
      session,
      session.competition
    );

    if (remainingSeconds <= 0) {
      session.status = "expired";
      await session.save();

      return res.status(400).json({
        success: false,
        message: "Your crossword time has expired."
      });
    }

    const entry = session.crossword.entries.id(entryId);

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: "Crossword entry not found."
      });
    }

    const existing = await CrosswordSubmission.findOne({
      session: session._id,
      entry: entry._id,
      isCorrect: true
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        correct: true,
        alreadySolved: true,
        message: "This entry has already been solved."
      });
    }

    const submittedAnswer = normalizeAnswer(answer);
    const correctAnswer = getEntryCorrectAnswer(
      session,
      entry
    );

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
        message: "Incorrect answer. Try again."
      });
    }

    let submission;

    try {
      submission = await CrosswordSubmission.create({
        competition: session.competition._id,
        session: session._id,
        crossword: session.crossword._id,
        team: session.team._id,
        entry: entry._id,
        submittedBy: req.user._id,
        answer: submittedAnswer,
        pointsAwarded: entry.points,
        isCorrect: true
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(200).json({
          success: true,
          correct: true,
          alreadySolved: true,
          message: "This entry has already been solved."
        });
      }

      throw error;
    }

    const solvedCount = await CrosswordSubmission.countDocuments({
      session: session._id,
      isCorrect: true
    });

    let completed = false;

    if (solvedCount >= session.crossword.entries.length) {
      session.status = "completed";
      session.completedAt = new Date();
      await session.save();
      completed = true;
    }

    const team = await getTeamSummary(
      session.competition._id,
      session.team._id
    );

    return res.status(200).json({
      success: true,
      correct: true,
      alreadySolved: false,
      message: completed
        ? "Correct answer! You completed your crossword."
        : "Correct answer!",
      solvedEntry: {
        id: entry._id,
        solution: correctAnswer
      },
      pointsAwarded: submission.pointsAwarded,
      solvedCount,
      totalEntries: session.crossword.entries.length,
      completed,
      team
    });
  } catch (error) {
    console.error("Submit crossword answer error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit your answer."
    });
  }
};

exports.applyCrosswordPenalty = async (req, res) => {
  try {
    const { eventId, reason } = req.body;

    if (
      typeof eventId !== "string" ||
      !eventId.trim() ||
      eventId.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid penalty event ID is required."
      });
    }

    const session = await getPlayerSession(
      req.user._id,
      true
    );

    if (
      !session ||
      !session.competition ||
      !session.crossword ||
      !session.team
    ) {
      return res.status(404).json({
        success: false,
        message: "You do not have an active crossword assignment."
      });
    }

    const remainingSeconds = getRemainingSeconds(
      session,
      session.competition
    );

    if (
      session.competition.status !== "live" ||
      remainingSeconds <= 0
    ) {
      if (
        session.competition.status === "live" &&
        remainingSeconds <= 0
      ) {
        session.status = "expired";
        await session.save();
      }

      return res.status(400).json({
        success: false,
        message: "Your crossword session is not active."
      });
    }

    const pointsDeducted = 30;

    let penalty;

    try {
      penalty = await CrosswordPenalty.create({
        competition: session.competition._id,
        session: session._id,
        crossword: session.crossword._id,
        team: session.team._id,
        user: req.user._id,
        eventId: eventId.trim(),
        pointsDeducted,
        reason:
          typeof reason === "string" && reason.trim()
            ? reason.trim().slice(0, 200)
            : "Left the crossword page"
      });
    } catch (error) {
      if (error.code === 11000) {
        const team = await getTeamSummary(
          session.competition._id,
          session.team._id
        );

        return res.status(200).json({
          success: true,
          alreadyApplied: true,
          message: "This penalty has already been applied.",
          team
        });
      }

      throw error;
    }

    const team = await getTeamSummary(
      session.competition._id,
      session.team._id
    );

    return res.status(200).json({
      success: true,
      alreadyApplied: false,
      pointsDeducted: penalty.pointsDeducted,
      team
    });
  } catch (error) {
    console.error("Apply crossword penalty error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to apply the penalty."
    });
  }
};

exports.getCrosswordLeaderboard = async (req, res) => {
  try {
    const { competitionId } = req.query;

    if (!competitionId || !isValidId(competitionId)) {
      return res.status(400).json({
        success: false,
        message: "A valid competition ID is required."
      });
    }

    const competition = await CrosswordCompetition.findById(
      competitionId
    ).select("title status");

    if (!competition) {
      return res.status(404).json({
        success: false,
        message: "Competition not found."
      });
    }

    const sessions = await CrosswordTeamSession.find({
      competition: competitionId
    }).select("_id team user");

    const teamMap = new Map();

    for (const session of sessions) {
      const teamId = String(session.team);

      if (!teamMap.has(teamId)) {
        teamMap.set(teamId, {
          teamId,
          playerCount: 0,
          pointsEarned: 0,
          penalties: 0,
          adjustments: 0,
          players: new Map()
        });
      }

      const item = teamMap.get(teamId);
      item.playerCount++;

      if (!item.players.has(String(session.user))) {
        item.players.set(String(session.user), {
          userId: String(session.user),
          username: "Unknown player",
          pointsEarned: 0,
          penalties: 0,
          score: 0
        });
      }
    }

    const sessionIds = sessions.map(
      (session) => session._id
    );

    const userIds = sessions.map(
      (session) => session.user
    );

    const teamIds = [...teamMap.keys()];

    const [
      submissions,
      penalties,
      adjustments,
      teams,
      users
    ] = await Promise.all([
      CrosswordSubmission.find({
        competition: competitionId,
        session: { $in: sessionIds },
        isCorrect: true
      }).select("team pointsAwarded submittedBy"),

      CrosswordPenalty.find({
        competition: competitionId,
        session: { $in: sessionIds }
      }).select("team pointsDeducted user"),

      CrosswordScoreAdjustment.find({
        competition: competitionId,
        team: { $in: teamIds }
      }).select("team points"),

      Team.find({
        _id: { $in: teamIds }
      }).select("name"),

      User.find({
        _id: { $in: userIds }
      }).select("discordUsername")
    ]);

    const userNames = new Map(
      users.map((user) => [
        String(user._id),
        user.discordUsername
      ])
    );

    for (const item of teamMap.values()) {
      for (const player of item.players.values()) {
        player.username =
          userNames.get(player.userId) || "Unknown player";
      }
    }

    for (const submission of submissions) {
      const item = teamMap.get(String(submission.team));

      if (!item) {
        continue;
      }

      item.pointsEarned += submission.pointsAwarded;

      const player = item.players.get(
        String(submission.submittedBy)
      );

      if (player) {
        player.pointsEarned += submission.pointsAwarded;
      }
    }

    for (const penalty of penalties) {
      const item = teamMap.get(String(penalty.team));

      if (!item) {
        continue;
      }

      item.penalties += penalty.pointsDeducted;

      const player = item.players.get(
        String(penalty.user)
      );

      if (player) {
        player.penalties += penalty.pointsDeducted;
      }
    }

    for (const adjustment of adjustments) {
      const item = teamMap.get(String(adjustment.team));

      if (item) {
        item.adjustments += adjustment.points;
      }
    }

    const teamNames = new Map(
      teams.map((team) => [
        String(team._id),
        team.name
      ])
    );

    const leaderboard = [...teamMap.values()]
      .map((item) => {
        const players = [...item.players.values()]
          .map((player) => ({
            ...player,
            score:
              player.pointsEarned -
              player.penalties
          }))
          .sort((a, b) => b.score - a.score);

        return {
          teamId: item.teamId,
          name: teamNames.get(item.teamId) || "Unknown team",
          playerCount: item.playerCount,
          pointsEarned: item.pointsEarned,
          penalties: item.penalties,
          adjustments: item.adjustments,
          score:
            item.pointsEarned -
            item.penalties +
            item.adjustments,
          players
        };
      })
      .sort((a, b) => b.score - a.score)
      .map((item, index) => ({
        rank: index + 1,
        ...item
      }));

    return res.status(200).json({
      success: true,
      competition: {
        id: competition._id,
        title: competition.title,
        status: competition.status
      },
      leaderboard
    });
  } catch (error) {
    console.error("Crossword leaderboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load the leaderboard."
    });
  }
};
