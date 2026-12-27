import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { api, setToken } from "@gullak/core/api";

import { API_URL } from "@/api";
import { theme } from "@/theme";

type Mode = "login" | "signup";

/** Email and password, the same two calls the web login page makes. */
export default function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signup = mode === "signup";
  const canSubmit = Boolean(email.trim()) && password.length >= 8 && !busy && Boolean(API_URL);

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    try {
      const res = signup ? await api.signup(email.trim(), password, name.trim() || "Friend") : await api.login(email.trim(), password);
      setToken(res.access_token);
      router.replace("/");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.page} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.mark}>Gullak</Text>
          <Text style={styles.title}>{signup ? "Create your account" : "Sign in"}</Text>
          <Text style={styles.sub}>
            {signup
              ? "One account, one household, and a ledger that starts empty."
              : "Welcome back. Your ledger is where you left it."}
          </Text>

          {!API_URL ? (
            <Text style={styles.warn}>
              No EXPO_PUBLIC_API_URL is set, so there is no server to sign in to. Start the API and restart Expo with it.
            </Text>
          ) : null}

          {signup ? (
            <View style={styles.field}>
              <Text style={styles.label}>Your name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Vaibhav"
                placeholderTextColor={theme.dim}
                style={styles.input}
                autoCapitalize="words"
              />
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={theme.dim}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="at least 8 characters"
              placeholderTextColor={theme.dim}
              style={styles.input}
              secureTextEntry
              autoCapitalize="none"
              textContentType="password"
            />
          </View>

          {error ? (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          ) : null}

          <Pressable
            style={[styles.submit, !canSubmit && styles.submitOff]}
            onPress={() => void submit()}
            disabled={!canSubmit}
            accessibilityRole="button"
          >
            {busy ? (
              <ActivityIndicator color={theme.card} />
            ) : (
              <Text style={styles.submitText}>{signup ? "Create account" : "Sign in"}</Text>
            )}
          </Pressable>

          <Pressable onPress={() => { setMode(signup ? "login" : "signup"); setError(""); }} accessibilityRole="button">
            <Text style={styles.switch}>
              {signup ? "Already have an account? Sign in" : "New here? Create an account"}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.paper },
  flex: { flex: 1 },
  body: { padding: 24, paddingTop: 48 },
  mark: { fontSize: 15, fontWeight: "700", color: theme.green, letterSpacing: 0.5 },
  title: { marginTop: 18, fontSize: 26, fontWeight: "700", color: theme.ink },
  sub: { marginTop: 6, fontSize: 14, color: theme.ink2 },
  warn: { marginTop: 14, fontSize: 13, color: theme.clayInk },
  field: { marginTop: 16 },
  label: { marginBottom: 6, fontSize: 13, fontWeight: "600", color: theme.ink2 },
  input: {
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: theme.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: theme.card,
    color: theme.ink,
    fontSize: 15,
  },
  error: { marginTop: 14, fontSize: 13, color: theme.danger },
  submit: {
    marginTop: 22,
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  submitOff: { backgroundColor: theme.dim, opacity: 0.6 },
  submitText: { color: theme.card, fontWeight: "700", fontSize: 15 },
  switch: { marginTop: 16, textAlign: "center", fontSize: 13, color: theme.green, fontWeight: "600" },
});
