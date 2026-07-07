import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { TOKEN_KEY } from "@/api/client";
import { decodeJwt } from "@/api/jwt";
import type { CurrentUser } from "@/api/hooks/useAuth";

/**
 * Application-wide auth context.
 *
 * <p>Wraps the lower-level {@code useLogin} / {@code useLogout} / {@code useCurrentUser}
 * hooks from {@code @/api/hooks/useAuth} in a stable context object that
 * every component can read without re-running the token decode.
 *
 * <p>The token is the single source of truth — username and role are decoded
 * from it (no verification; the backend re-checks authorisation on every
 * request). When the token is cleared, the context reverts to "guest".
 */
interface AuthContextValue {
  isAuthenticated: boolean;
  user: CurrentUser | null;
  /** Persist {@code token} and refresh the cached user. */
  setToken: (token: string) => void;
  /** Clear the token and cached user. */
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_EVENT = "esports:auth-change";

function readUserFromStorage(): CurrentUser | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  const payload = decodeJwt(token);
  if (!payload) return null;
  const role = Array.isArray(payload.role) ? payload.role[0] ?? "" : payload.role ?? "";
  return { username: payload.sub ?? "", role };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(() => readUserFromStorage());

  // Cross-tab sync: another tab logged in/out — reflect it here.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY) {
        setUser(readUserFromStorage());
      }
    };
    const onLocalSync = () => setUser(readUserFromStorage());
    window.addEventListener("storage", onStorage);
    window.addEventListener(STORAGE_EVENT, onLocalSync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(STORAGE_EVENT, onLocalSync);
    };
  }, []);

  const setToken = useCallback((token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(readUserFromStorage());
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: user !== null,
      user,
      setToken,
      logout,
    }),
    [user, setToken, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
