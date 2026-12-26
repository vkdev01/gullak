import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import "@/api";
import { hydrateStorage } from "@/storage";
import { theme } from "@/theme";

export default function RootLayout() {
  const [ready, setReady] = useState(false);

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
