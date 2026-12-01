import { api } from "@/shared/api";
import { type PlatformActions } from "../model/types";
import { type ActionContext } from "./actionContext";

export function createNotificationActions(
  context: ActionContext,
): Pick<PlatformActions, "markNotificationsRead"> {
  const { signedInUser, refresh, setStorageError } = context;
  return {
    markNotificationsRead: () => {
      if (!signedInUser) return;
      void api("/notifications/read-all", { method: "POST", body: {} })
        .then(() => refresh())
        .catch(() => setStorageError("Не удалось отметить уведомления прочитанными"));
    },
  };
}
