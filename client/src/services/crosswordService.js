
import api from "./api";

const crosswordService = {
  getActive: async () => {
    const response = await api.get("/crossword/active");
    return response.data;
  },

  submitAnswer: async (entryId, answer) => {
    const response = await api.post("/crossword/submit", {
      entryId,
      answer
    });

    return response.data;
  },

  applyPenalty: async (eventId, reason) => {
    const response = await api.post("/crossword/penalty", {
      eventId,
      reason
    });

    return response.data;
  },

  getLeaderboard: async (competitionId) => {
    const response = await api.get("/crossword/leaderboard", {
      params: { competitionId }
    });

    return response.data;
  },

  getAll: async () => {
    const response = await api.get("/admin/crossword");
    return response.data;
  },

  create: async (data) => {
    const response = await api.post("/admin/crossword", data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.patch(`/admin/crossword/${id}`, data);
    return response.data;
  },

  publish: async (id) => {
    const response = await api.patch(`/admin/crossword/${id}/publish`);
    return response.data;
  },

  close: async (id) => {
    const response = await api.patch(`/admin/crossword/${id}/close`);
    return response.data;
  },

  reopen: async (id) => {
    const response = await api.patch(`/admin/crossword/${id}/reopen`);
    return response.data;
  },

  resetTimer: async (id) => {
    const response = await api.patch(`/admin/crossword/${id}/reset-timer`);
    return response.data;
  },

  getCompetitions: async () => {
    const response = await api.get("/admin/competitions");
    return response.data;
  },

  getCompetition: async (competitionId) => {
    const response = await api.get(
      `/admin/competitions/${competitionId}`
    );

    return response.data;
  },

  createCompetition: async (data) => {
    const response = await api.post("/admin/competitions", data);
    return response.data;
  },

  updateCompetition: async (competitionId, data) => {
    const response = await api.patch(
      `/admin/competitions/${competitionId}`,
      data
    );

    return response.data;
  },

  startCompetition: async (competitionId) => {
    const response = await api.patch(
      `/admin/competitions/${competitionId}/start`
    );

    return response.data;
  },

  closeCompetition: async (competitionId) => {
    const response = await api.patch(
      `/admin/competitions/${competitionId}/close`
    );

    return response.data;
  },

  reopenCompetition: async (competitionId) => {
    const response = await api.patch(
      `/admin/competitions/${competitionId}/reopen`
    );

    return response.data;
  },

  adjustTeamScore: async (competitionId, data) => {
    const response = await api.post(
      `/admin/competitions/${competitionId}/adjust-score`,
      data
    );

    return response.data;
  },

  getTrickQuestions: async (params = {}) => {
    const response = await api.get("/admin/trick-questions", {
      params
    });

    return response.data;
  },

  createTrickQuestion: async (data) => {
    const response = await api.post("/admin/trick-questions", data);
    return response.data;
  },

  updateTrickQuestion: async (questionId, data) => {
    const response = await api.patch(
      `/admin/trick-questions/${questionId}`,
      data
    );

    return response.data;
  },

  deleteTrickQuestion: async (questionId) => {
    const response = await api.delete(
      `/admin/trick-questions/${questionId}`
    );

    return response.data;
  }
};

export default crosswordService;
