/**
 * HTTP client for the Exa E-Sports backend.
 *
 * Wraps an axios instance with two concerns:
 *
 * 1. **Auth** — a request interceptor attaches the JWT from
 *    `localStorage['esports_token']` to every outgoing request.
 * 2. **Envelope unwrap + error toasts** — the backend wraps every
 *    response in `ApiResponse<T> = { success, data, error, timestamp }`.
 *    A response interceptor returns the inner `data`; an error
 *    interceptor extracts a message, toasts it (or clears the token +
 *    redirects on `401`).
 *
 * Because the interceptor returns the *unwrapped* payload, the bare
 * axios instance is kept private. The exported `api` object exposes
 * typed helpers (`api.get<T>(...)`, etc.) whose `Promise<T>` matches the
 * inner payload rather than `AxiosResponse<T>`.
 */
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

import { toast } from "@/hooks/use-toast";

const TOKEN_KEY = "esports_token";

const instance: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080/api",
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT ---------------------------------------------------------------
instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Unwrap ApiResponse on success -------------------------------------------
// Typed as `AxiosResponse` to satisfy axios's interceptor contract, but the
// returned value is the inner `data` payload. Callers go through the typed
// helpers below rather than the raw instance, so this is safe.
instance.interceptors.response.use(
  (response: AxiosResponse) => {
    const payload = response.data as { data?: unknown } | undefined;
    return (payload?.data ?? response.data) as unknown as AxiosResponse;
  },
  (error: AxiosError) => {
    const body = error.response?.data as
      | { error?: string; message?: string }
      | undefined;
    const message =
      body?.error ?? body?.message ?? error.message ?? "Request failed";

    if (error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      // Avoid redirect loops if we're already on /login.
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    } else {
      toast({
        title: "Something went wrong",
        description: message,
        variant: "destructive",
      });
    }

    return Promise.reject(new Error(message));
  },
);

// ---------------------------------------------------------------------------
// Typed helpers.
//
// Each helper casts the interceptor-unwrapped payload through `unknown` to
// the caller's expected `T`. This is sound because the backend guarantees
// every successful response carries `{ data: T }` and the success
// interceptor already strips the envelope.
// ---------------------------------------------------------------------------

interface TypedApi {
  /**
   * Each verb is generic: `api.get<Player[]>(url)` returns `Promise<Player[]>`.
   * If the type argument is omitted it defaults to `unknown`.
   */
  get: <T = unknown>(url: string, config?: Parameters<AxiosInstance["get"]>[1]) => Promise<T>;
  post: <T = unknown>(
    url: string,
    body?: unknown,
    config?: Parameters<AxiosInstance["post"]>[2],
  ) => Promise<T>;
  put: <T = unknown>(
    url: string,
    body?: unknown,
    config?: Parameters<AxiosInstance["put"]>[2],
  ) => Promise<T>;
  patch: <T = unknown>(
    url: string,
    body?: unknown,
    config?: Parameters<AxiosInstance["patch"]>[2],
  ) => Promise<T>;
  delete: <T = unknown>(
    url: string,
    config?: Parameters<AxiosInstance["delete"]>[1],
  ) => Promise<T>;
  /** Raw axios instance — escape hatch when the typed helpers aren't enough. */
  raw: AxiosInstance;
}

// `asUnwrapped<T>` bridges axios's nominal `AxiosResponse` (what the
// interceptor typing claims to return) to the actual unwrapped payload `T`.
const asUnwrapped = <T,>(p: Promise<unknown>): Promise<T> =>
  p.then((r) => r as T);

const api: TypedApi = {
  get: (url, config) => asUnwrapped(instance.get(url, config)),
  post: (url, body, config) => asUnwrapped(instance.post(url, body, config)),
  put: (url, body, config) => asUnwrapped(instance.put(url, body, config)),
  patch: (url, body, config) => asUnwrapped(instance.patch(url, body, config)),
  delete: (url, config) => asUnwrapped(instance.delete(url, config)),
  raw: instance,
};

export { api, TOKEN_KEY };
