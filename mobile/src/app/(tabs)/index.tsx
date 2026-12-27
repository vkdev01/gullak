import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAgent, type Message } from "@gullak/core/hooks/useAgent";
import { useChatModel } from "@gullak/core/hooks/useChatModel";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";
import { transcribe, type AudioClip } from "@gullak/core/sarvam/client";

import AgentReply from "@/components/assistant/AgentReply";
import Composer from "@/components/assistant/Composer";
import { theme } from "@/theme";

const SUGGESTIONS: { title: string; text: string }[] = [
  { title: "How am I doing?", text: "Is mahine kitna bacha?" },
  { title: "Break it down", text: "Where did my money go this month?" },
  { title: "Add by talking", text: "Aaj Swiggy pe 380 aur auto ko 90" },
  { title: "Set a budget", text: "Food ke liye 8000 ka budget banao" },
  { title: "Save for something", text: "Start a Goa trip goal of 50000" },
  { title: "Get advice", text: "Review my money: what is wrong and what should I do?" },
];

export default function AssistantScreen() {
  const router = useRouter();
  const { apiKey } = useSarvamKey();
  const { model, saveModel } = useChatModel();
  const chat = useAgent(apiKey);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const end = useRef<ScrollViewInstance>(null);

  const busy = Boolean(chat.busy);
  const ready = Boolean(apiKey);

  function send(text: string) {
    if (!text.trim() || !ready || busy) return;
    void chat.send(text);
    setDraft("");
  }

  function onClip(clip: AudioClip) {
    if (busy || !ready) return;
    setNotice("");
    void chat.send(() => transcribe(apiKey, clip, "codemix"));
  }

  function onConfirm(m: Extract<Message, { role: "gullak" }>) {
    const action = m.actions[0];
    if (m.local && action) void chat.confirmImport(m.id, action);
    else void chat.confirm(m.id);
  }

  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <View style={styles.top}>
        <Text style={styles.mark}>Gullak</Text>
        {chat.messages.length > 0 ? (
          <Pressable
            style={[styles.newChat, busy && styles.disabled]}
            onPress={chat.reset}
            disabled={busy}
            accessibilityRole="button"
          >
            <Text style={styles.newChatText}>New chat</Text>
          </Pressable>
        ) : null}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={end}
          style={styles.scroll}
          contentContainerStyle={styles.thread}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => end.current?.scrollToEnd({ animated: true })}
        >
          {chat.messages.length === 0 ? (
            <View style={styles.welcome}>
              <Text style={styles.welcomeTitle}>Namaste. What shall we do with your money?</Text>
              <Text style={styles.welcomeBody}>
                Type in your language. Gullak reads your ledger through its own functions, and nothing changes
                until you confirm it.
              </Text>
              <View style={styles.suggestions}>
                {SUGGESTIONS.map((x) => (
                  <Pressable
                    key={x.text}
                    style={[styles.suggestion, busy && styles.disabled]}
                    onPress={() => (ready ? send(x.text) : setDraft(x.text))}
                    disabled={busy}
                    accessibilityRole="button"
                  >
                    <Text style={styles.suggestionTitle}>{x.title}</Text>
                    <Text style={styles.suggestionText}>{x.text}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {chat.messages.map((m) =>
            m.role === "user" ? (
              <View key={m.id} style={styles.mine}>
                <Text style={styles.mineText}>{m.text}</Text>
              </View>
            ) : m.role === "error" ? (
              <Text key={m.id} style={styles.error} accessibilityRole="alert">
                {m.text}
              </Text>
            ) : (
              <View key={m.id} style={styles.turn}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>G</Text>
                </View>
                <AgentReply
                  message={m}
                  apiKey={apiKey}
                  busy={busy}
                  onConfirm={() => onConfirm(m)}
                  onCancel={() => chat.cancel(m.id)}
                  onUndo={() => void chat.undo(m.id, m.outcomes ?? [])}
                />
              </View>
            ),
          )}

          {chat.busy ? <Text style={styles.typing}>{chat.busy}</Text> : null}
        </ScrollView>

        {notice ? (
          <Text style={styles.notice} accessibilityRole="alert">
            {notice}
          </Text>
        ) : null}

        {!ready ? (
          <View style={styles.keyCard}>
            <Text style={styles.keyText}>Add your Sarvam API key to start chatting.</Text>
            <Pressable
              style={styles.keyButton}
              onPress={() => router.push("/settings")}
              accessibilityRole="button"
            >
              <Text style={styles.keyButtonText}>Open Settings</Text>
            </Pressable>
          </View>
        ) : null}

        <Composer
          value={draft}
          onChangeText={setDraft}
          onSend={() => send(draft)}
          onClip={onClip}
          onError={setNotice}
          busy={busy}
          ready={ready}
          model={model}
          onModel={saveModel}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.paper },
  flex: { flex: 1 },
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: theme.greenInk,
  },
  mark: { fontSize: 18, fontWeight: "800", color: theme.card },
  newChat: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.greenSoft,
  },
  newChatText: { fontSize: 12, color: theme.greenSoft },
  disabled: { opacity: 0.5 },
  scroll: { flex: 1 },
  thread: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12, gap: 14 },
  welcome: { paddingVertical: 24 },
  welcomeTitle: { fontSize: 24, fontWeight: "700", color: theme.ink, textAlign: "center" },
  welcomeBody: { marginTop: 8, fontSize: 14, lineHeight: 20, color: theme.ink2, textAlign: "center" },
  suggestions: { marginTop: 18, gap: 8 },
  suggestion: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  suggestionTitle: { fontSize: 14, fontWeight: "700", color: theme.ink },
  suggestionText: { marginTop: 2, fontSize: 12, color: theme.dim },
  mine: {
    alignSelf: "flex-end",
    maxWidth: "85%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius,
    borderBottomRightRadius: 4,
    backgroundColor: theme.green,
  },
  mineText: { fontSize: 15, lineHeight: 21, color: theme.card },
  notice: { marginHorizontal: 16, marginBottom: 6, fontSize: 13, color: theme.danger },
  error: { fontSize: 13, color: theme.danger },
  turn: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.greenInk,
  },
  avatarText: { fontSize: 14, fontWeight: "800", color: theme.greenSoft },
  typing: { fontSize: 12, color: theme.dim },
  keyCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
    gap: 10,
  },
  keyText: { fontSize: 13, lineHeight: 19, color: theme.ink2 },
  keyButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  keyButtonText: { color: theme.card, fontWeight: "600", fontSize: 14 },
});
