import { type PlatformState } from "./types";

// Состояние загружается с сервера в PlatformProvider; демо-массивы больше не используются.
export const initialState: PlatformState = {
  users: [],
  teams: [],
  tournaments: [],
  tournamentApplications: [],
  logs: [],
  invitations: [],
  notifications: [],
  feedback: [],
};
