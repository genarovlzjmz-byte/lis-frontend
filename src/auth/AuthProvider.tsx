import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import {
  keycloakLoginWithQuimiosToken,
  logoutDirect,
  refreshToken as refreshTokenApi,
  decodeJwtPayload,
  type AuthTokens,
} from "./auth-service";
import { setTokenGetter } from "@/api/api-client";
import type { LisRole } from "@/types";

// ---- Types ----

export interface LisUser {
  id: string;
  email: string;
  name: string;
  roles: LisRole[];
  sucursalId?: string;
}

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: LisUser | null;
  accessToken: string | null;
  login: (usuario: string, quimiosToken: string) => Promise<LisUser>;
  logout: () => Promise<void>;
  hasRole: (role: LisRole) => boolean;
  hasAnyRole: (...roles: LisRole[]) => boolean;
  isPaciente: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  loginError: string | null;
}

const STORAGE_KEY = "lis_auth";
const LAST_ACTIVITY_KEY = "lis_last_activity";
const FALLBACK_IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const AUTH_DEBUG =
  import.meta.env.VITE_AUTH_DEBUG === "true" ||
  (import.meta.env.DEV && import.meta.env.VITE_AUTH_DEBUG !== "false");

function authDebug(event: string, payload?: Record<string, unknown>) {
  if (!AUTH_DEBUG) return;
  const timestamp = new Date().toISOString();
  if (payload) {
    console.log(`[LIS Auth Debug][${timestamp}] ${event}`, payload);
    return;
  }
  console.log(`[LIS Auth Debug][${timestamp}] ${event}`);
}

// ---- Context ----

const AuthContext = createContext<AuthContextValue | null>(null);

// ---- Provider ----

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [user, setUser] = useState<LisUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // ---- Extract user from Keycloak JWT ----
  const extractUser = useCallback((accessToken: string): LisUser => {
    const payload = decodeJwtPayload(accessToken);
    let roles: string[] = [];
    if (payload.realm_access?.roles) roles = payload.realm_access.roles;
    if (payload.resource_access) {
      for (const client of Object.values(payload.resource_access) as any[]) {
        if (client?.roles) roles = [...roles, ...client.roles];
      }
    }
    const INTERNAL = new Set(["offline_access", "uma_authorization", "default-roles-lis"]);
    const filteredRoles = [...new Set(roles)].filter((r) => !INTERNAL.has(r)) as LisRole[];
    return {
      id: payload.sub ?? "unknown",
      email: payload.email ?? "",
      name: payload.name ?? payload.preferred_username ?? payload.sub ?? "",
      roles: filteredRoles,
      sucursalId: payload.sucursal_id,
    };
  }, []);

  // ---- Save tokens to sessionStorage ----
  const persistTokens = useCallback((t: AuthTokens | null) => {
    if (t) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const clearAuthState = useCallback(() => {
    authDebug("clear-auth-state");
    setTokens(null);
    setUser(null);
    persistTokens(null);
    sessionStorage.removeItem(LAST_ACTIVITY_KEY);
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
  }, [persistTokens]);

  const markActivity = useCallback(() => {
    const now = Date.now();
    // Avoid excessive writes while still keeping an accurate inactivity window.
    if (now - lastActivityRef.current < 1000) return;
    lastActivityRef.current = now;
    sessionStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    authDebug("activity-marked", { lastActivityMs: now });
  }, []);

  const isSessionActive = useCallback((_t?: AuthTokens | null) => {
    const idleMs = FALLBACK_IDLE_TIMEOUT_MS;
    return Date.now() - lastActivityRef.current <= idleMs;
  }, []);

  // ---- Schedule auto-refresh ----
  const scheduleRefresh = useCallback(
    (t: AuthTokens) => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      const refreshIn = Math.max((t.expires_in - 30) * 1000, 5000);
      authDebug("schedule-refresh", { expiresInSec: t.expires_in, refreshInMs: refreshIn });
      refreshTimerRef.current = setTimeout(async () => {
        if (!isSessionActive(t)) {
          authDebug("refresh-skipped-idle");
          clearAuthState();
          return;
        }
        try {
          const newTokens = await refreshTokenApi(t.refresh_token);
          setTokens(newTokens);
          setUser(extractUser(newTokens.access_token));
          persistTokens(newTokens);
          authDebug("refresh-success");
          scheduleRefresh(newTokens);
        } catch {
          authDebug("refresh-failed");
          clearAuthState();
        }
      }, refreshIn);
    },
    [clearAuthState, extractUser, isSessionActive, persistTokens],
  );

  // ---- Restore session on mount ----
  useEffect(() => {
    const storedActivity = Number(sessionStorage.getItem(LAST_ACTIVITY_KEY) ?? 0);
    lastActivityRef.current = Number.isFinite(storedActivity) && storedActivity > 0
      ? storedActivity
      : Date.now();
    authDebug("restore-session-start", {
      storedActivityMs: storedActivity,
      resolvedLastActivityMs: lastActivityRef.current,
    });

    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const t: AuthTokens = JSON.parse(stored);
        const payload = decodeJwtPayload(t.access_token);
        const expiry = (payload.exp ?? 0) * 1000;
        if (!isSessionActive(t)) {
          authDebug("restore-session-idle-expired");
          clearAuthState();
          setIsLoading(false);
          return;
        }
        if (expiry > Date.now()) {
          authDebug("restore-session-token-still-valid");
          setTokens(t);
          setUser(extractUser(t.access_token));
          scheduleRefresh(t);
        } else if (t.refresh_token) {
          authDebug("restore-session-token-expired-refreshing");
          refreshTokenApi(t.refresh_token)
            .then((newTokens) => {
              setTokens(newTokens);
              setUser(extractUser(newTokens.access_token));
              persistTokens(newTokens);
              scheduleRefresh(newTokens);
            })
            .catch(() => {
              authDebug("restore-session-refresh-failed");
              clearAuthState();
            });
        }
      } catch {
        authDebug("restore-session-parse-failed");
        clearAuthState();
      }
    }
    setIsLoading(false);
  }, [clearAuthState, extractUser, isSessionActive, persistTokens, scheduleRefresh]);

  // ---- Track user activity and auto-logout when idle ----
  useEffect(() => {
    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
      "focus",
      "touchstart",
    ];

    const onActivity = () => markActivity();
    events.forEach((eventName) => {
      window.addEventListener(eventName, onActivity, { passive: true });
    });

    const idleCheck = window.setInterval(() => {
      if (tokens && !isSessionActive(tokens)) {
        authDebug("idle-check-expired");
        clearAuthState();
      }
    }, 15_000);

    return () => {
      events.forEach((eventName) => {
        window.removeEventListener(eventName, onActivity);
      });
      window.clearInterval(idleCheck);
    };
  }, [clearAuthState, isSessionActive, markActivity, tokens]);

  // ---- Sync token getter for axios ----
  useEffect(() => {
    setTokenGetter(() => tokens?.access_token);
  }, [tokens]);

  // ---- Cleanup timer ----
  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, []);

  // ---- Login: usuario + quimiosToken → Keycloak JWT ----
  const login = useCallback(
    async (usuario: string, quimiosToken: string): Promise<LisUser> => {
      setLoginError(null);
      try {
        const t = await keycloakLoginWithQuimiosToken(usuario, quimiosToken);
        const u = extractUser(t.access_token);
        markActivity();
        authDebug("login-success", { userId: u.id, roles: u.roles });
        setTokens(t);
        setUser(u);
        persistTokens(t);
        scheduleRefresh(t);
        setTokenGetter(() => t.access_token);
        return u;
      } catch (err: any) {
        authDebug("login-failed", { message: err?.message });
        setLoginError(err.message);
        throw err;
      }
    },
    [extractUser, markActivity, persistTokens, scheduleRefresh],
  );

  // ---- Logout ----
  const logout = useCallback(async () => {
    authDebug("logout-start");
    if (tokens?.refresh_token) await logoutDirect(tokens.refresh_token);
    clearAuthState();
    authDebug("logout-complete");
  }, [clearAuthState, tokens]);

  // ---- Role helpers ----
  const hasRole = (role: LisRole) => user?.roles.includes(role) ?? false;
  const hasAnyRole = (...roles: LisRole[]) =>
    roles.some((r) => user?.roles.includes(r));

  const value: AuthContextValue = {
    isAuthenticated: !!tokens && !!user,
    isLoading,
    user,
    accessToken: tokens?.access_token ?? null,
    login,
    logout,
    hasRole,
    hasAnyRole,
    isPaciente: hasRole("PACIENTE"),
    isStaff: hasAnyRole("RECEPCION", "TECNICO", "QUIMICO", "ADMIN"),
    isAdmin: hasRole("ADMIN"),
    loginError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ---- Hook ----

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
