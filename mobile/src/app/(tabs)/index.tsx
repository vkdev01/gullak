import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/theme";

export default function AssistantScreen() {
  return (
    <View style={styles.page}>
      <Text style={styles.title}>Assistant</Text>
      <Text style={styles.body}>The chat lands in Phase 1. The core it talks to is already here.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, padding: 20, backgroundColor: theme.paper },
  title: { fontSize: 24, fontWeight: "700", color: theme.ink },
  body: { marginTop: 8, fontSize: 15, color: theme.ink2 },
});
