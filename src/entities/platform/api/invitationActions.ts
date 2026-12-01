import { api } from "@/shared/api";
import { type PlatformActions } from "../model/types";
import { type ActionContext } from "./actionContext";

export function createInvitationActions(
  context: ActionContext,
): Pick<PlatformActions, "sendInvitation" | "respondInvitation" | "cancelInvitation"> {
  const { signedInUser, refresh } = context;

  return {
    sendInvitation: async (teamId, recipientId) => {
      if (!signedInUser) throw new Error("Требуется авторизация");
      await api("/invitations", { method: "POST", body: { teamId, recipientId } });
      await refresh();
    },

    respondInvitation: async (invitationId, response) => {
      if (!signedInUser) throw new Error("Требуется авторизация");
      await api(`/invitations/${invitationId}/${response === "accepted" ? "accept" : "decline"}`, {
        method: "POST",
        body: {},
      });
      await refresh();
      if (response === "accepted") window.location.reload();
    },

    cancelInvitation: async (invitationId) => {
      if (!signedInUser) throw new Error("Требуется авторизация");
      await api(`/invitations/${invitationId}`, { method: "DELETE" });
      await refresh();
    },
  };
}
