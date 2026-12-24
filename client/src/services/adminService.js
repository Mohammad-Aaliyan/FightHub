
import api from "./api";

const adminService = {
  verifyAccess: async (accessCode) => {
    const response = await api.post("/admin/verify", {
      accessCode
    });

    return response.data;
  },

  getOverview: async () => {
    const response = await api.get("/admin/overview");
    return response.data;
  },

  addParticipant: async (discordUsername) => {
    const response = await api.post("/admin/participants", {
      discordUsername
    });

    return response.data;
  },

  createTeam: async (name, members, captainUsername) => {
    const response = await api.post("/admin/teams", {
      name,
      members,
      captainUsername
    });

    return response.data;
  },

  updateParticipantTeam: async (participantId, teamId) => {
    const response = await api.patch(
      `/admin/participants/${participantId}/team`,
      { teamId }
    );

    return response.data;
  },

  changeTeamCaptain: async (teamId, captainUsername) => {
    const response = await api.patch(
      `/admin/teams/${teamId}/captain`,
      { captainUsername }
    );

    return response.data;
  },

  setTeamLock: async (teamId, locked) => {
    const response = await api.patch(
      `/admin/teams/${teamId}/lock`,
      { locked }
    );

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
    const response = await api.post(
      "/admin/competitions",
      data
    );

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

  adjustTeamScore: async (competitionId, teamId, points, reason) => {
    const response = await api.post(
      `/admin/competitions/${competitionId}/adjust-score`,
      {
        teamId,
        points,
        reason
      }
    );

    return response.data;
  },

  getTrickQuestions: async (params = {}) => {
    const response = await api.get(
      "/admin/trick-questions",
      { params }
    );

    return response.data;
  },

  createTrickQuestion: async (data) => {
    const response = await api.post(
      "/admin/trick-questions",
      data
    );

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

export default adminService;
