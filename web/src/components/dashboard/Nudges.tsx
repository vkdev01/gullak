"use client";

import { useEffect, useMemo, useState } from "react";
import SarvamKey from "@/components/sarvam/SarvamKey";
import SpeakButton from "@/components/sarvam/SpeakButton";
import s from "@/components/sarvam/sarvam.module.scss";
import Select from "@/components/ui/Select";
import { useSarvamKey } from "@/hooks/useSarvamKey";
import { api, type Dashboard, type GroupRow } from "@/lib/api";
import { LANGUAGES, translate } from "@/lib/sarvam/client";
import { buildNudges } from "@/lib/sarvam/nudges";

const LANGUAGE_STORAGE = "gullak.nudge_language";

export default function Nudges({ data }: { data: Dashboard }) {
  const { apiKey } = useSarvamKey();
  const [language, setLanguage] = useState("en-IN");
  const [merchants, setMerchants] = useState<GroupRow[] | null>(null);
  const [translated, setTranslated] = useState<{ from: string; lines: string[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => setLanguage(localStorage.getItem(LANGUAGE_STORAGE) ?? "en-IN"), []);

  useEffect(() => {
    api.group("merchant", data.period_start, data.period_end).then(setMerchants, () => setMerchants([]));
  }, [data]);

  // waits for merchants so the same nudges are not translated twice
  const english = useMemo(() => (merchants ? buildNudges(data, merchants) : []), [data, merchants]);
  const source = `${language}|${english.join("|")}`;

  useEffect(() => {
    setError("");
    if (language === "en-IN" || !apiKey || english.length === 0) return;
    let stale = false;
    Promise.all(english.map((line) => translate(apiKey, line, language))).then(
      (lines) => !stale && setTranslated({ from: source, lines }),
      (e: Error) => !stale && setError(e.message),
    );
    return () => {
      stale = true;
    };
  }, [apiKey, language, english, source]);

  if (english.length === 0) return null;

  const ready = translated?.from === source;
  const lines = ready ? translated.lines : english;
  const spoken = ready ? language : "en-IN";

  return (
    <section className={s.panel}>
      <div className={s.head}>
        <h2 className={s.title}>Nudges</h2>
        <Select
          value={language}
          onChange={(code) => {
            setLanguage(code);
            localStorage.setItem(LANGUAGE_STORAGE, code);
          }}
          aria-label="Language for nudges"
          options={LANGUAGES.map((l) => ({ value: l.code, label: l.name }))}
        />
      </div>
      {language !== "en-IN" && !apiKey && (
        <>
          <p className={s.hint}>Add your Sarvam key to translate these and hear them.</p>
          <SarvamKey />
        </>
      )}
      {error && <p className={s.error}>{error}</p>}
      <ul className={s.list}>
        {lines.map((line) => (
          <li key={line} className={s.item}>
            <span>{line}</span>
            {apiKey && <SpeakButton apiKey={apiKey} text={line} language={spoken} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
