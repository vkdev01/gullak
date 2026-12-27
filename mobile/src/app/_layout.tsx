import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { getToken } from "@gullak/core/api";

import "@/api";
import { hydrateStorage } from "@/storage";
import { theme } from "@/theme";

/** Signed out goes to /login; signed in never sits on /login. Runs after storage is hydrated. */
function useAuthGate(ready: boolean) {
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!ready) return;
    const onLogin = segments[0] === "login";
    const signedIn = Boolean(getToken());
    if (!signedIn && !onLogin) router.replace("/login");
    else if (signedIn && onLogin) router.replace("/");
  }, [ready, segments, router]);
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  useAuthGate(ready);

  useEffect(() => {
    hydrateStorage()
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.paper }}>
        <ActivityIndicator color={theme.green} />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.paper } }} />;
}
