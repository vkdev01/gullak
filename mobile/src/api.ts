import { configureApiClient } from "@gullak/core/api";
import { router } from "expo-router";

/** The FastAPI base URL. Unset means the app has no data source yet. */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "";

configureApiClient({
  baseUrl: API_URL,
  // A 401 means the token is gone or expired: send the user back to sign in.
  onUnauthorized: () => router.replace("/login"),
});
