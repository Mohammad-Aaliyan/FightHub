
import api from "./api";

const teamService = {
  getMyTeam: async () => {
    const response = await api.get("/teams/my-team");
    return response.data;
  }
};

export default teamService;
