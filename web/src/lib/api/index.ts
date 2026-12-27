/**
 * Web wiring for the shared core: the transport (FastAPI when an API URL is set,
 * the browser demo store otherwise), the storage adapter (localStorage) and the
 * 401 redirect. Every web file imports the api from here; the core holds the code.
 */
import { configureApiClient, setDemoStore } from "@gullak/core/api";
import { setStorage } from "@gullak/core/storage";
import { demo } from "./demo";

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

if (typeof window !== "undefined") {
  setStorage({
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
    removeItem: (key) => window.localStorage.removeItem(key),
  });
}

configureApiClient({
  baseUrl,
  onUnauthorized: () => {
    const loginPath = `${basePath}/login/`;
    if (window.location.pathname !== loginPath) window.location.assign(loginPath);
  },
});

if (!baseUrl) setDemoStore(demo);

export * from "@gullak/core/api";
