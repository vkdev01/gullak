import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";

import type { AudioClip } from "@gullak/core/sarvam/client";

import { theme } from "@/theme";

type Props = {
  disabled?: boolean;
  onClip: (clip: AudioClip) => void;
  onError: (message: string) => void;
};

/** Press to record, press again to send; stops itself before Saaras' 30 second limit. */
export default function MicButton({ disabled, onClip, onError }: Props) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function stop() {
    if (timer.current) clearTimeout(timer.current);
    try {
      await recorder.stop();
      setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      const uri = recorder.uri;
      setRecording(false);
      if (uri) onClip({ uri, name: "clip.m4a", type: "audio/mp4" });
      else onError("Did not catch that. Try again a little closer to the mic.");
    } catch {
      setRecording(false);
      onError("Could not stop the recording. Try again.");
    }
  }

  async function start() {
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        onError("Microphone access is off. Allow it for Gullak in system settings, or type instead.");
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
      timer.current = setTimeout(() => void stop(), 29_000);
    } catch {
      onError("Could not use the microphone. Allow access, or type instead.");
    }
  }

  return (
    <Pressable
      style={[styles.button, recording && styles.recording, (disabled && !recording) && styles.off]}
      onPress={() => (recording ? void stop() : void start())}
      disabled={disabled && !recording}
      accessibilityRole="button"
      accessibilityLabel={recording ? "Stop recording" : "Speak"}
      accessibilityState={{ selected: recording }}
    >
      <Text style={[styles.label, recording && styles.labelOn]}>{recording ? "Stop" : "Speak"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radiusSm,
    borderWidth: 1,
    borderColor: theme.line,
    backgroundColor: theme.card,
  },
  recording: { borderColor: theme.danger, backgroundColor: theme.butterSoft },
  off: { opacity: 0.5 },
  label: { fontSize: 14, fontWeight: "600", color: theme.ink2 },
  labelOn: { color: theme.danger },
});
