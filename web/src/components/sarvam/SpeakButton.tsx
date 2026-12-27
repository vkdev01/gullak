"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { speak, spokenLanguage } from "@gullak/core/sarvam/client";
import s from "./sarvam.module.scss";

/** Give it key={text} so a new text drops the old audio. */
export default function SpeakButton({ apiKey, text, language }: { apiKey: string; text: string; language?: string }) {
  const [audio, setAudio] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function play() {
    setBusy(true);
    setError("");
    try {
      setAudio(await speak(apiKey, text, language ?? (await spokenLanguage(apiKey, text))));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (audio) return <audio className={s.audio} src={audio} controls autoPlay />;

  return (
    <span>
      <button type="button" className={s.link} onClick={() => void play()} disabled={busy}>
        <Icon name="volume" size={14} />
        {busy ? "Preparing audio…" : "Listen"}
      </button>
      {error && <span className={s.error}> {error}</span>}
    </span>
  );
}
