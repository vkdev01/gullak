import { configureApiClient } from "@gullak/core/api";

/** The FastAPI base URL. Unset means the app has no data source yet. */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "";

configureApiClient({
  baseUrl: API_URL,
  // Phase 1 routes to the login screen; for now the token is simply dropped.
  onUnauthorized: () => undefined,
});
