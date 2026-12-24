
const CrosswordSubmission = require("../models/CrosswordSubmission");
const CrosswordPenalty = require("../models/CrosswordPenalty");
const CrosswordScoreAdjustment = require("../models/CrosswordScoreAdjustment");

const getTeamCompetitionScore = async (competitionId, teamId) => {
  const [submissionResult, penaltyResult, adjustmentResult] =
    await Promise.all([
      CrosswordSubmission.aggregate([
        {
          $match: {
            competition: competitionId,
            team: teamId,
            isCorrect: true
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$pointsAwarded" }
          }
        }
      ]),
      CrosswordPenalty.aggregate([
        {
          $match: {
            competition: competitionId,
            team: teamId
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$pointsDeducted" }
          }
        }
      ]),
      CrosswordScoreAdjustment.aggregate([
        {
          $match: {
            competition: competitionId,
            team: teamId
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$points" }
          }
        }
      ])
    ]);

  const pointsEarned = submissionResult[0]?.total || 0;
  const penalties = penaltyResult[0]?.total || 0;
  const adjustments = adjustmentResult[0]?.total || 0;

  return {
    pointsEarned,
    penalties,
    adjustments,
    score: pointsEarned - penalties + adjustments
  };
};

module.exports = {
  getTeamCompetitionScore
};
