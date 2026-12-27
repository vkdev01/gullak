import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Message } from "@gullak/core/hooks/useAgent";

import CardTable from "@/components/assistant/CardTable";
import RichText from "@/components/assistant/RichText";
import SpeakButton from "@/components/sarvam/SpeakButton";
import { theme } from "@/theme";

/** The spoken text drops the markdown the reply is written in. */
const plainText = (text: string) => text.replace(/\*\*/g, "").replace(/^\s*[-*]\s+/gm, "");

export type Reply = Extract<Message, { role: "gullak" }>;

type Props = {
  message: Reply;
  apiKey?: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onUndo: () => void;
};

const SETTLED: Partial<Record<NonNullable<Reply["state"]>, string>> = {
  done: "Done",
  cancelled: "Not confirmed, nothing changed",
  undone: "Undone",
};

export default function AgentReply({ message, apiKey, busy, onConfirm, onCancel, onUndo }: Props) {
  const { text, cards, actions, state, outcomes } = message;
  const danger = actions.some((a) => a.danger);
  const canUndo = state === "done" && Boolean(outcomes?.some((o) => o.undo));
  const pending = state === "waiting" || state === "working";

  return (
    <View style={styles.reply}>
      {cards.map((card, i) => (
        <CardTable key={i} card={card} />
      ))}
      {text ? <RichText text={text} /> : null}
      {text && apiKey ? <SpeakButton key={text} apiKey={apiKey} text={plainText(text)} /> : null}

      {actions.length > 0 ? (
        <View style={[styles.action, danger && styles.actionDanger]}>
          {actions.map((action) => (
            <View key={action.id} style={styles.actionBody}>
              <Text style={styles.actionTitle}>{action.title}</Text>
              {action.lines.map((line, i) => (
                <Text key={i} style={styles.actionLine}>
                  • {line}
                </Text>
              ))}
            </View>
          ))}

          {pending ? (
            <View style={styles.buttons}>
              <Pressable
                style={[styles.confirm, busy && styles.disabled]}
                onPress={onConfirm}
                disabled={busy}
                accessibilityRole="button"
              >
                <Text style={styles.confirmText}>
                  {state === "working" ? "Working…" : danger ? "Yes, delete" : "Confirm"}
                </Text>
              </Pressable>
              <Pressable
                style={[styles.cancel, busy && styles.disabled]}
                onPress={onCancel}
                disabled={busy}
                accessibilityRole="button"
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.settledRow}>
              {state ? <Text style={styles.settled}>{SETTLED[state]}</Text> : null}
              {canUndo ? (
                <Pressable onPress={onUndo} disabled={busy} accessibilityRole="button">
                  <Text style={[styles.undo, busy && styles.disabled]}>Undo</Text>
                </Pressable>
              ) : null}
            </View>
          )}

          {state === "done"
            ? outcomes
                ?.flatMap((o) => o.lines)
                .map((line, i) => (
                  <Text key={i} style={styles.outcome}>
                    ✓ {line.replace(/\be\d+ /g, "")}
                  </Text>
                ))
            : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  reply: { flex: 1, alignItems: "flex-start", gap: 8 },
  action: {
    alignSelf: "stretch",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.green,
    backgroundColor: theme.greenSoft,
  },
  actionDanger: { borderColor: theme.danger, backgroundColor: theme.card },
  actionBody: { marginBottom: 8 },
  actionTitle: { fontSize: 13, fontWeight: "700", color: theme.ink, marginBottom: 6 },
  actionLine: { fontSize: 13, lineHeight: 19, color: theme.ink2 },
  buttons: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
  confirm: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  confirmText: { color: theme.card, fontWeight: "600", fontSize: 14 },
  cancel: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  cancelText: { color: theme.ink2, fontWeight: "600", fontSize: 14 },
  disabled: { opacity: 0.5 },
  settledRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  settled: { fontSize: 12, color: theme.dim },
  undo: { fontSize: 12, fontWeight: "700", color: theme.green, textDecorationLine: "underline" },
  outcome: { marginTop: 6, fontSize: 13, fontWeight: "600", color: theme.greenInk },
});
