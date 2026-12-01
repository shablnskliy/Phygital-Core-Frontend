import { api, tokenStore } from "@/shared/api";
import { mapUser, type UserDto } from "@/entities/platform/api/mappers";

import type { AuthUser, RegisterPayload, ProfilePatch } from "../model/auth-types";

type AuthResponse = { token: string; expiresAt?: string; user: UserDto };
type RegisterResponse = { token?: string; user: UserDto; requiresVerification: boolean };

const toAuthUser = (dto: UserDto): AuthUser => ({
  ...mapUser(dto),
  avatar: dto.avatar ?? "",
  bio: dto.bio ?? "",
});

export type RegisterResult = { user: AuthUser; requiresVerification: boolean };

export const authService = {
  async login(email: string, password: string): Promise<AuthUser> {
    const data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    });
    tokenStore.set(data.token);
    return toAuthUser(data.user);
  },

  async register(payload: RegisterPayload): Promise<RegisterResult> {
    const data = await api<RegisterResponse>("/auth/register", {
      method: "POST",
      auth: false,
      body: payload,
    });
    if (data.token) tokenStore.set(data.token);
    return {
      user: toAuthUser(data.user),
      requiresVerification: Boolean(data.requiresVerification),
    };
  },

  async verifyEmail(email: string, code: string): Promise<AuthUser> {
    const data = await api<AuthResponse>("/auth/verify-email", {
      method: "POST",
      auth: false,
      body: { email, code },
    });
    tokenStore.set(data.token);
    return toAuthUser(data.user);
  },

  async resendCode(email: string, purpose: "verify_email" | "reset_password"): Promise<void> {
    await api("/auth/resend-code", { method: "POST", auth: false, body: { email, purpose } });
  },

  async requestPasswordReset(email: string): Promise<void> {
    await api("/auth/forgot-password", { method: "POST", auth: false, body: { email } });
  },

  async resetPassword(email: string, code: string, newPassword: string): Promise<void> {
    await api("/auth/reset-password", {
      method: "POST",
      auth: false,
      body: { email, code, newPassword },
    });
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    if (!tokenStore.get()) return null;
    try {
      const dto = await api<UserDto>("/auth/me");
      return toAuthUser(dto);
    } catch {
      tokenStore.clear();
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* сессия всё равно очищается локально */
    }
    tokenStore.clear();
  },

  async updateProfile(_userId: string, patch: ProfilePatch): Promise<AuthUser> {
    const dto = await api<UserDto>("/auth/me", { method: "PATCH", body: patch });
    return toAuthUser(dto);
  },

  async changePassword(
    _userId: string,
    currentPassword: string,
    nextPassword: string,
  ): Promise<void> {
    const data = await api<AuthResponse>("/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword: nextPassword },
    });
    if (data?.token) tokenStore.set(data.token);
  },
};
