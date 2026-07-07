/**
 * Auth hooks + helpers.
 *
 * `useLogin` is a mutation that posts credentials and stores the JWT.
 * `useLogout` is a plain function (no server call needed — stateless JWT).
 * `useCurrentUser` decodes the stored token and returns
 * `{ username, role } | null`. The decode is pure (no verification);
 * the backend remains the source of truth for authorisation — this
 * just drives UI affordances (show/hide admin nav, etc.).
 *
 * AuthContext (Task 3.4) wraps these in a React context; the hooks here
 * remain the lowest layer and are usable directly.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, TOKEN_KEY } from "@/api/client";
import { decodeJwt } from "@/api/jwt";
import { queryKeys } from "@/api/queryClient";
import type { LoginResponse } from "@/api/types";

export interface CurrentUser {
  username: string;
  role: string;
}

function readCurrentUser(): CurrentUser | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  const payload = decodeJwt(token);
  if (!payload) return null;
  const role = Array.isArray(payload.role) ? payload.role[0] ?? "" : payload.role ?? "";
  return {
    username: payload.sub ?? "",
    role,
  };
}

// ---- Hooks ---------------------------------------------------------------

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { username: string; password: string }) =>
      api.post<LoginResponse>("/auth/login", input),
    onSuccess: (data) => {
      const token = data.token;
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
      }
      qc.invalidateQueries({ queryKey: queryKeys.players.all() });
    },
  });
}

/**
 * Logout: clears the stored token and purges the React Query cache.
 * No server round-trip — JWT is stateless.
 */
export function useLogout() {
  const qc = useQueryClient();
  return () => {
    localStorage.removeItem(TOKEN_KEY);
    qc.clear();
  };
}

/**
 * Reactive current-user selector. Re-reads the token from localStorage
 * on each mount/focus so a cleared token is reflected in the UI.
 */
export function useCurrentUser() {
  return useQuery<CurrentUser | null>({
    queryKey: ["auth", "currentUser"],
    queryFn: readCurrentUser,
    staleTime: Infinity,
  });
}
