import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000"
});

export async function fetchTeams() {
  const response = await api.get("/teams");
  return response.data;
}

export async function fetchDraftState() {
  const response = await api.get("/state");
  return response.data;
}

export async function startDraft(userTeamId) {
  const response = await api.post("/start-draft", { userTeamId });
  return response.data;
}

export async function submitPick(playerId) {
  const response = await api.post("/pick", { playerId });
  return response.data;
}
