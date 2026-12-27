import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import { setToken } from "@gullak/core/api";
import { CHAT_MODELS } from "@gullak/core/sarvam/client";
import { useChatModel } from "@gullak/core/hooks/useChatModel";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";

import { API_URL } from "@/api";
import { theme } from "@/theme";

export default function SettingsScreen() {
  const router = useRouter();
  const { apiKey, saveKey } = useSarvamKey();
  const { model, saveModel } = useChatModel();
  const [draft, setDraft] = useState(apiKey);

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Settings</Text>

      <Text style={styles.label}>Sarvam API key</Text>
      <TextInput
        value={draft}
        onChangeText={setDraft}
        placeholder="paste your key"
        placeholderTextColor={theme.dim}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
      />
      <Pressable style={styles.button} onPress={() => saveKey(draft)}>
        <Text style={styles.buttonText}>Save key</Text>
      </Pressable>
      <Text style={styles.hint}>{apiKey ? "A key is saved on this device." : "No key saved yet."}</Text>

      <Text style={styles.label}>Chat model</Text>
      {CHAT_MODELS.map((m) => (
        <Pressable
          key={m.id}
          style={[styles.option, model === m.id && styles.optionOn]}
          onPress={() => saveModel(m.id)}
        >
          <Text style={styles.optionName}>{m.name}</Text>
          <Text style={styles.hint}>{m.hint}</Text>
        </Pressable>
      ))}

      <Text style={styles.label}>API</Text>
      <Text style={styles.hint}>{API_URL || "No EXPO_PUBLIC_API_URL set."}</Text>

      <Pressable
        style={styles.signOut}
        onPress={() => {
          setToken(null);
          router.replace("/login");
        }}
        accessibilityRole="button"
      >
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  signOut: {
    marginTop: 28,
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  signOutText: { fontSize: 14, fontWeight: "600", color: theme.danger },
  page: { flex: 1, padding: 20, backgroundColor: theme.paper },
  title: { fontSize: 24, fontWeight: "700", color: theme.ink },
  label: { marginTop: 20, marginBottom: 6, fontSize: 13, fontWeight: "600", color: theme.ink2 },
  input: {
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: theme.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: theme.card,
    color: theme.ink,
  },
  button: {
    marginTop: 10,
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  buttonText: { color: theme.card, fontWeight: "600" },
  hint: { marginTop: 6, fontSize: 13, color: theme.dim },
  option: {
    marginTop: 8,
    padding: 12,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  optionOn: { borderColor: theme.green, backgroundColor: theme.greenSoft },
  optionName: { fontSize: 15, fontWeight: "600", color: theme.ink },
});
