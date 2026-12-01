"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { type User, type authService } from "@/entities/user/@x/platform";
import { apiList, tokenStore } from "@/shared/api";
import { platformService } from "../api/platformService";
import { createPlatformActions } from "../api/createPlatformActions";
import {
  mapApplication,
  mapFeedback,
  mapInvitation,
  mapLog,
  mapNotification,
  mapTeam,
  mapTournament,
  mapUser,
  type ApplicationDto,
  type FeedbackDto,
  type InvitationDto,
  type LogDto,
  type NotificationDto,
  type TeamDto,
  type TournamentDto,
  type UserDto,
} from "../api/mappers";
import { initialState } from "./initialState";
import { type PlatformActions, type PlatformState } from "./types";

const PlatformContext = createContext<PlatformActions | null>(null);
const PlatformLoadingContext = createContext(true);

async function safeList<T>(path: string): Promise<T[]> {
  try {
    return await apiList<T>(path);
  } catch {
    return [];
  }
}

export function PlatformProvider({
  children,
  actor: signedInUser,
  accountService,
}: {
  children: ReactNode;
  actor: User | null;
  accountService: typeof authService;
}) {
  const [state, setState] = useState<PlatformState>(initialState);
  const [storageError, setStorageError] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchState = useCallback(async (): Promise<PlatformState> => {
    const [teams, tournaments] = await Promise.all([
      safeList<TeamDto>("/teams?limit=100"),
      safeList<TournamentDto>("/tournaments?limit=100"),
    ]);

    const next: PlatformState = {
      ...initialState,
      teams: teams.map(mapTeam),
      tournaments: tournaments.map(mapTournament),
    };

    if (tokenStore.get()) {
      const [incoming, outgoing, applications, notifications] = await Promise.all([
        safeList<InvitationDto>("/invitations?box=incoming&limit=100"),
        safeList<InvitationDto>("/invitations?box=outgoing&limit=100"),
        safeList<ApplicationDto>(
          signedInUser?.role === "ADMIN"
            ? "/admin/applications?limit=100"
            : "/tournament-applications?limit=100",
        ),
        safeList<NotificationDto>("/notifications?limit=100"),
      ]);

      const byId = new Map<string, InvitationDto>();
      [...incoming, ...outgoing].forEach((item) => byId.set(item.id, item));

      next.invitations = [...byId.values()].map(mapInvitation);
      next.tournamentApplications = applications.map(mapApplication);
      next.notifications = notifications.map(mapNotification);

      if (signedInUser?.role === "ADMIN") {
        const [users, feedback, logs] = await Promise.all([
          safeList<UserDto>("/admin/users?limit=100"),
          safeList<FeedbackDto>("/admin/feedback?limit=100"),
          safeList<LogDto>("/admin/logs?limit=100"),
        ]);
        next.users = users.map(mapUser);
        next.feedback = feedback.map(mapFeedback);
        next.logs = logs.map(mapLog);
      }
    }

    return next;
  }, [signedInUser?.role]);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const next = await fetchState();
      setState(next);
      setStorageError("");
    } catch (reason) {
      setStorageError(
        reason instanceof Error
          ? reason.message
          : "Не удалось загрузить данные. Проверьте соединение и обновите страницу.",
      );
    } finally {
      setLoading(false);
    }
  }, [fetchState]);

  useEffect(() => {
    let active = true;
    void fetchState()
      .then((next) => {
        if (!active) return;
        setState(next);
        setStorageError("");
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setStorageError(
          reason instanceof Error
            ? reason.message
            : "Не удалось загрузить данные. Проверьте соединение и обновите страницу.",
        );
        setLoading(false);
      });
    const unsubscribe = platformService.subscribe(() => void refresh());
    return () => {
      active = false;
      unsubscribe();
    };
  }, [fetchState, refresh]);

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<User>).detail;
      if (!detail?.id) return;
      setState((previous) => ({
        ...previous,
        users: previous.users.some((item) => item.id === detail.id)
          ? previous.users.map((item) => (item.id === detail.id ? { ...item, ...detail } : item))
          : [...previous.users, detail],
      }));
    };
    window.addEventListener("phygital:user-sync", sync);
    return () => window.removeEventListener("phygital:user-sync", sync);
  }, []);

  const actions = useMemo(
    () =>
      createPlatformActions(
        state,
        signedInUser,
        accountService,
        async (change) => {
          setState((previous) => change(previous));
        },
        setStorageError,
        refresh,
      ),
    [state, signedInUser, accountService, refresh],
  );

  return (
    <PlatformLoadingContext.Provider value={loading}>
      <PlatformContext.Provider value={actions}>
        {storageError && (
          <p className="storage-error" role="alert">
            {storageError}
          </p>
        )}
        {children}
      </PlatformContext.Provider>
    </PlatformLoadingContext.Provider>
  );
}

export function PlatformActionsProvider({
  value,
  children,
}: {
  value: PlatformActions;
  children: ReactNode;
}) {
  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatformLoading() {
  return useContext(PlatformLoadingContext);
}

export function usePlatformStore() {
  const value = useContext(PlatformContext);
  if (!value) throw new Error("usePlatformStore requires PlatformProvider");
  return value;
}
