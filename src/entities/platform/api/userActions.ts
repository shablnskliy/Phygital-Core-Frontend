import { api } from "@/shared/api";
import { type PlatformActions } from "../model/types";
import { type ActionContext } from "./actionContext";

export function createUserActions(
  context: ActionContext,
): Pick<PlatformActions, "createUser" | "updateUser" | "resetPassword" | "deleteUser"> {
  const { state, signedInUser, requireAdmin, refresh } = context;

  return {
    createUser: async (payload) => {
      requireAdmin();
      if (payload.password.length < 8)
        throw new Error("Пароль должен содержать не менее 8 символов");
      await api("/admin/users", {
        method: "POST",
        body: {
          firstName: payload.firstName,
          lastName: payload.lastName,
          email: payload.email,
          password: payload.password,
          role: "USER",
          status: "ACTIVE",
        },
      });
      await refresh();
    },

    updateUser: async (id, patch) => {
      requireAdmin();
      const existing = state.users.find((user) => user.id === id);
      if (!existing) throw new Error("Пользователь не найден");
      const next = { ...existing, ...patch };
      await api(`/admin/users/${id}`, {
        method: "PATCH",
        body: {
          firstName: next.firstName,
          lastName: next.lastName,
          email: next.email,
          phone: next.phone ?? "",
          telegram: next.telegram ?? "",
          birthDate: next.birthDate ?? "",
          bio: next.bio ?? "",
          avatar: next.avatar ?? "",
          role: next.role,
          status: "ACTIVE",
        },
      });
      await refresh();
    },

    resetPassword: async (id) => {
      requireAdmin();
      await api(`/admin/users/${id}/reset-password`, { method: "POST" });
      await refresh();
    },

    deleteUser: async (id) => {
      requireAdmin();
      if (id === signedInUser?.id) throw new Error("Нельзя удалить текущий аккаунт");
      await api(`/admin/users/${id}`, { method: "DELETE" });
      await refresh();
    },
  };
}
