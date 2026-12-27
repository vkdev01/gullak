import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAudioPlayer } from "expo-audio";
import { File, Paths } from "expo-file-system";

import { speak, spokenLanguage } from "@gullak/core/sarvam/client";

import { theme } from "@/theme";

type Props = { apiKey: string; text: string; language?: string };

/** Bulbul reads the text aloud; the wav comes back as a data URL and is written to the cache to play. */
export default function SpeakButton({ apiKey, text, language }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const player = useAudioPlayer(null);

  async function play() {
    setBusy(true);
    setError("");
    try {
      const dataUrl = await speak(apiKey, text, language ?? (await spokenLanguage(apiKey, text)));
      const base64 = dataUrl.split(",")[1] ?? "";
      const clip = new File(Paths.cache, "gullak-speech.wav");
      if (clip.exists) clip.delete();
      clip.create();
      clip.write(base64, { encoding: "base64" });
      player.replace({ uri: clip.uri });
      player.play();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => void play()} disabled={busy} accessibilityRole="button" accessibilityLabel="Listen">
        <Text style={[styles.link, busy && styles.busy]}>{busy ? "Preparing audio…" : "Listen"}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  link: { fontSize: 13, fontWeight: "600", color: theme.green },
  busy: { color: theme.dim },
  error: { fontSize: 12, color: theme.danger },
});
