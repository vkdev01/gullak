"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { useSarvamKey } from "@/hooks/useSarvamKey";
import s from "./sarvam.module.scss";

export default function SarvamKey() {
  const { apiKey, saveKey } = useSarvamKey();
  const [draft, setDraft] = useState("");

  if (apiKey) {
    return (
      <p className={s.hint}>
        Using your Sarvam key, saved in this browser.{" "}
        <button type="button" className={s.link} onClick={() => saveKey("")}>
          Remove key
        </button>
      </p>
    );
  }

  return (
    <form
      className={s.row}
      onSubmit={(e) => {
        e.preventDefault();
        saveKey(draft);
        setDraft("");
      }}
    >
      <input
        className={s.field}
        type="password"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Paste your Sarvam API key"
        aria-label="Sarvam API key"
        autoComplete="off"
      />
      <Button size="sm" type="submit" disabled={!draft.trim()}>
        Save key
      </Button>
      <a className={s.link} href="https://indus.sarvam.ai/key-management" target="_blank" rel="noreferrer">
        Get a key
      </a>
    </form>
  );
}
