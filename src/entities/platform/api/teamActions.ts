import { type Team } from "@/entities/team/@x/platform";
import { api } from "@/shared/api";
import { type PlatformActions } from "../model/types";
import { type ActionContext } from "./actionContext";
import { mapTeam, type TeamDto } from "./mappers";

const DEFAULT_DISCIPLINE = "Фиджитал-спорт";

export function createTeamActions(
  context: ActionContext,
): Pick<
  PlatformActions,
  | "createTeam"
  | "createCaptainTeam"
  | "updateTeam"
  | "addTeamMember"
  | "removeTeamMember"
  | "leaveTeam"
  | "assignCaptain"
  | "deleteTeam"
> {
  const { signedInUser, refresh } = context;

  return {
    createTeam: async (draft) => {
      if (!draft.name.trim()) throw new Error("Введите название команды");
      if (!draft.playerIds.length) throw new Error("Добавьте хотя бы одного игрока");
      if (!draft.captainId) throw new Error("Назначьте капитана");
      await api("/admin/teams", {
        method: "POST",
        body: {
          name: draft.name.trim(),
          discipline: DEFAULT_DISCIPLINE,
          memberIds: draft.playerIds,
          captainId: draft.captainId,
        },
      });
      await refresh();
    },

    createCaptainTeam: async (name) => {
      if (!signedInUser) throw new Error("Войдите в аккаунт, чтобы создать команду");
      if (signedInUser.role === "ADMIN")
        throw new Error("Администратор не может входить в игровой состав");
      if (!name.trim()) throw new Error("Введите название команды");
      const dto = await api<TeamDto>("/teams", {
        method: "POST",
        body: { name: name.trim(), discipline: DEFAULT_DISCIPLINE },
      });
      await refresh();
      return mapTeam(dto) as Team;
    },

    updateTeam: async (id, patch) => {
      const name = patch.name?.trim();
      if (!name) throw new Error("Введите название команды");
      await api(`/teams/${id}`, { method: "PATCH", body: { name } });
      await refresh();
    },

    deleteTeam: async (id) => {
      await api(`/teams/${id}`, { method: "DELETE" });
      await refresh();
    },

    leaveTeam: async (teamId) => {
      if (!signedInUser) throw new Error("Войдите в аккаунт");
      await api(`/teams/${teamId}/leave`, { method: "POST", body: {} });
      await refresh();
      window.location.reload();
    },

    removeTeamMember: async (teamId, userId) => {
      await api(`/teams/${teamId}/members/${userId}`, { method: "DELETE" });
      await refresh();
    },

    addTeamMember: async (teamId, userId) => {
      await api(`/teams/${teamId}/members`, { method: "POST", body: { userId } });
      await refresh();
    },

    assignCaptain: async (teamId, userId) => {
      await api(`/teams/${teamId}/captain`, { method: "POST", body: { userId } });
      await refresh();
    },
  };
}
