import { api, uploadDataUrl } from "@/shared/api";
import { type Tournament } from "@/entities/tournament/@x/platform";
import { type PlatformActions } from "../model/types";
import { type ActionContext } from "./actionContext";

const DEFAULT_DISCIPLINE = "Фиджитал-спорт";

function toIso(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString();
}

export function createTournamentActions(
  context: ActionContext,
): Pick<
  PlatformActions,
  | "submitTournamentApplication"
  | "createTournament"
  | "updateTournament"
  | "deleteTournament"
  | "updateTournamentApplication"
> {
  const { state, signedInUser, refresh } = context;

  const buildBody = async (tournament: Tournament) => {
    const startAt = toIso(tournament.startAt);
    const endAt = toIso(tournament.endAt);
    if (!startAt) throw new Error("Укажите дату начала");
    if (!endAt) throw new Error("Укажите дату окончания");
    if (new Date(endAt) <= new Date(startAt))
      throw new Error("Дата окончания должна быть позднее начала");
    const imageUrl = tournament.imageUrl ? await uploadDataUrl(tournament.imageUrl) : "";
    return {
      name: tournament.name.trim(),
      discipline: tournament.discipline || DEFAULT_DISCIPLINE,
      format: tournament.format ?? "",
      city: tournament.city.trim(),
      venue: tournament.venue ?? "",
      shortDescription: tournament.shortDescription.trim(),
      description: tournament.description ?? "",
      startAt,
      endAt,
      registrationEndsAt: toIso(tournament.registrationEndsAt) || null,
      imageUrl,
      rules: tournament.rules ?? [],
      teamSize: tournament.teamSize && tournament.teamSize > 0 ? tournament.teamSize : 5,
      maxTeams: tournament.maxTeams && tournament.maxTeams > 0 ? tournament.maxTeams : 16,
      organizerName: "",
      organizerUrl: "",
      prize: "",
      history: "",
      winnerTeamId: null,
      stages: [],
      gallery: [],
    };
  };

  return {
    submitTournamentApplication: async (teamId, tournamentId, additionalInfo) => {
      if (!signedInUser) throw new Error("Требуется авторизация");
      await api("/tournament-applications", {
        method: "POST",
        body: { teamId, tournamentId, additionalInfo: additionalInfo.trim() },
      });
      await refresh();
    },

    createTournament: async (draft) => {
      if (!draft.name.trim() || !draft.shortDescription.trim() || !draft.city.trim())
        throw new Error("Заполните обязательные поля");
      if (!draft.endAt) throw new Error("Укажите дату окончания");
      const body = await buildBody({
        id: "",
        publicNumber: "",
        name: draft.name,
        discipline: draft.discipline ?? DEFAULT_DISCIPLINE,
        format: draft.format ?? "",
        city: draft.city,
        venue: draft.venue ?? "",
        shortDescription: draft.shortDescription,
        description: draft.fullDescription ?? draft.shortDescription,
        startAt: draft.startAt,
        endAt: draft.endAt,
        registrationEndsAt: "",
        rules: [],
        imageUrl: draft.imageUrl ?? "",
        teamSize: draft.teamSize,
        maxTeams: draft.maxTeams,
      });
      await api("/tournaments", { method: "POST", body });
      await refresh();
    },

    updateTournament: async (id, patch) => {
      const existing = state.tournaments.find((item) => item.id === id);
      if (!existing) throw new Error("Турнир не найден");
      const next = { ...existing, ...patch };
      if (!next.name.trim() || !next.shortDescription.trim() || !next.city.trim())
        throw new Error("Заполните обязательные поля");
      if (!next.endAt) throw new Error("Укажите дату окончания");
      const body = await buildBody(next);
      await api(`/tournaments/${id}`, { method: "PATCH", body });
      await refresh();
    },

    deleteTournament: async (id) => {
      await api(`/tournaments/${id}`, { method: "DELETE" });
      await refresh();
    },

    updateTournamentApplication: async (id, status) => {
      await api(`/tournament-applications/${id}/status`, {
        method: "PATCH",
        body: { status },
      });
      await refresh();
    },
  };
}
