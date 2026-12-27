import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import MicButton from "@/components/sarvam/MicButton";
import ModelPicker from "@/components/assistant/ModelPicker";
import type { AudioClip } from "@gullak/core/sarvam/client";
import { theme } from "@/theme";

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onClip: (clip: AudioClip) => void;
  onError: (message: string) => void;
  busy: boolean;
  ready: boolean;
  model: string;
  onModel: (id: string) => void;
};

/** The message bar: model picker, text field, Speak, Send. */
export default function Composer({ value, onChangeText, onSend, onClip, onError, busy, ready, model, onModel }: Props) {
  const canSend = ready && !busy && Boolean(value.trim());

  return (
    <View style={styles.wrap}>
      <ModelPicker model={model} onModel={onModel} disabled={busy} />
      <View style={styles.bar}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={ready ? "Ask or tell Gullak anything…" : "Add your key to start"}
          placeholderTextColor={theme.dim}
          style={styles.field}
          editable={ready && !busy}
          multiline
          maxLength={2000}
          returnKeyType="send"
          blurOnSubmit={false}
          onSubmitEditing={onSend}
          accessibilityLabel="Message Gullak"
        />
        <MicButton disabled={busy || !ready} onClip={onClip} onError={onError} />
        <Pressable
          style={[styles.send, !canSend && styles.sendOff]}
          onPress={onSend}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Send"
        >
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  bar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 6,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  field: {
    flex: 1,
    maxHeight: 120,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    color: theme.ink,
  },
  send: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    backgroundColor: theme.green,
  },
  sendOff: { backgroundColor: theme.dim, opacity: 0.6 },
  sendText: { color: theme.card, fontWeight: "600", fontSize: 14 },
});
