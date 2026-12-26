import { storage } from "../storage";

/**
 * HTTP transport for the FastAPI service. Each app configures the base URL, the
 * storage the token lives in, and what a 401 does (web navigates to /login,
 * mobile shows the login screen).
 */
let API = "";
let onUnauthorized: (() => void) | null = null;

export function configureApiClient(options: { baseUrl?: string; onUnauthorized?: () => void }) {
  API = options.baseUrl ?? "";
  onUnauthorized = options.onUnauthorized ?? null;
}

const TOKEN_KEY = "gullak_token";

export const hasApi = () => Boolean(API);

export function getToken(): string | null {
  return storage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) storage.setItem(TOKEN_KEY, token);
  else storage.removeItem(TOKEN_KEY);
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (res.status === 401 && !path.startsWith("/auth/")) {
    setToken(null);
    onUnauthorized?.();
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(describeError(body.detail) ?? `Request failed (${res.status})`);
  }

  return res.status === 204 ? (undefined as T) : res.json();
}

/** FastAPI sends a string, or for validation errors a list of {loc, msg}; turn either into a sentence. */
function describeError(detail: unknown): string | null {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d: { loc?: (string | number)[]; msg?: string }) => {
        const field = d.loc?.filter((p) => p !== "body").join(".");
        return field ? `${field.replace(/_/g, " ")}: ${d.msg}` : d.msg;
      })
      .filter(Boolean)
      .join("; ");
  }
  return null;
}
