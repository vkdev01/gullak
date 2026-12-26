"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import s from "./sarvam.module.scss";

type Props = {
  disabled?: boolean;
  /** Icon only, for the message bar. */
  compact?: boolean;
  onClip: (audio: Blob) => void;
  onError: (message: string) => void;
};

/** Press to record, press again to send; stops itself before Saaras' 30 second limit. */
export default function MicButton({ disabled, compact, onClip, onError }: Props) {
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      const active = recorder.current;
      if (active && active.state !== "inactive") {
        active.onstop = null;
        active.stop();
        active.stream.getTracks().forEach((t) => t.stop());
      }
    },
    [],
  );

  const stop = () => {
    clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      next.ondataavailable = (e) => chunks.push(e.data);
      next.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        onClip(new Blob(chunks, { type: next.mimeType.split(";")[0] }));
      };
      recorder.current = next;
      next.start();
      setRecording(true);
      timer.current = setTimeout(stop, 29_000);
    } catch {
      onError("Could not use the microphone. Allow access, or type instead.");
    }
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      type="button"
      className={`${compact ? s.micRound : ""} ${recording ? s.recording : ""}`}
      disabled={disabled && !recording}
      aria-pressed={recording}
      aria-label={recording ? "Stop recording" : "Speak"}
      title={recording ? "Stop recording" : "Speak"}
      onClick={() => (recording ? stop() : void start())}
    >
      <Icon name={recording ? "stop" : "mic"} size={compact ? 18 : 15} />
      {!compact && (recording ? "Stop" : "Speak")}
    </Button>
  );
}
