"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { listen, type Listening } from "@/lib/record";
import s from "./sarvam.module.scss";

type Props = {
  disabled?: boolean;
  /** Icon only, for the message bar. */
  compact?: boolean;
  onClip: (audio: Blob) => void;
  onError: (message: string) => void;
};

/** Press once and speak; it sends when you pause. Pressing again sends at once. */
export default function MicButton({ disabled, compact, onClip, onError }: Props) {
  const [recording, setRecording] = useState(false);
  const session = useRef<AbortController | null>(null);
  const active = useRef<Listening | null>(null);

  useEffect(() => () => session.current?.abort(), []);

  async function start() {
    session.current?.abort();
    const controller = new AbortController();
    session.current = controller;
    setRecording(true);
    try {
      active.current = await listen(controller.signal);
      const clip = await active.current.clip;
      if (controller.signal.aborted) return;
      if (clip) onClip(clip);
      else onError("Didn't catch that. Tap the mic and try again.");
    } catch {
      onError("Could not use the microphone. Allow access, or type instead.");
    }
    active.current = null;
    setRecording(false);
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      type="button"
      className={`${compact ? s.micRound : ""} ${recording ? s.recording : ""}`}
      disabled={disabled && !recording}
      aria-pressed={recording}
      aria-label={recording ? "Send now" : "Speak"}
      title={recording ? "Listening: sends when you pause" : "Speak"}
      onClick={() => (recording ? active.current?.finish() : void start())}
    >
      <Icon name={recording ? "stop" : "mic"} size={compact ? 18 : 15} />
      {!compact && (recording ? "Listening…" : "Speak")}
    </Button>
  );
}
