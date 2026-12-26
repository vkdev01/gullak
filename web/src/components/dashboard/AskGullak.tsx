"use client";

import { useState, type FormEvent } from "react";
import MicButton from "@/components/sarvam/MicButton";
import SarvamKey from "@/components/sarvam/SarvamKey";
import SpeakButton from "@/components/sarvam/SpeakButton";
import s from "@/components/sarvam/sarvam.module.scss";
import Button from "@/components/ui/Button";
import { useSarvamKey } from "@/hooks/useSarvamKey";
import { api } from "@/lib/api";
import { askGullak, type Answer } from "@/lib/sarvam/ask";
import { transcribe } from "@/lib/sarvam/client";

const EXAMPLES = ["Is mahine kitna bacha?", "Food pe kitna gaya, pichhle mahine se zyada?", "என் இலக்கு எவ்வளவு முடிந்தது?"];

const LOOKUP_LABEL: Record<string, string> = {
  get_overview: "period overview",
  get_spending: "spending totals",
  get_goals_and_bills: "goals and bills",
  get_budgets: "budgets",
};

export default function AskGullak() {
  const { apiKey } = useSarvamKey();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(source: () => Promise<string>) {
    setBusy(true);
    setError("");
    setAnswer(null);
    try {
      const asked = await source();
      setQuestion(asked);
      setAnswer(await askGullak(apiKey, asked, api));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function ask(e: FormEvent) {
    e.preventDefault();
    if (question.trim()) void run(async () => question.trim());
  }

  return (
    <section className={s.panel}>
      <h2 className={s.title}>Ask Gullak</h2>
      <p className={s.hint}>
        Ask in any language. Sarvam 105B reads your ledger through Gullak&apos;s own functions, so the figures are
        computed, not guessed. Your question and the figures it looks up are sent to Sarvam.
      </p>
      <SarvamKey />
      {apiKey && (
        <>
          <form className={s.row} onSubmit={ask}>
            <input
              className={s.field}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Is mahine sabse zyada kharcha kahan hua?"
              aria-label="Your question"
            />
            <MicButton
              disabled={busy}
              onError={setError}
              onClip={(audio) => void run(() => transcribe(apiKey, audio, "transcribe"))}
            />
            <Button size="sm" type="submit" disabled={busy || !question.trim()}>
              {busy ? "Thinking…" : "Ask"}
            </Button>
          </form>
          <div className={s.chips}>
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className={s.chip}
                disabled={busy}
                onClick={() => void run(async () => example)}
              >
                {example}
              </button>
            ))}
          </div>
        </>
      )}
      <div aria-live="polite">
        {error && <p className={s.error}>{error}</p>}
        {answer && (
          <>
            <p className={s.answer}>{answer.text}</p>
            <div className={s.meta}>
              <SpeakButton key={answer.text} apiKey={apiKey} text={answer.text} />
              {answer.lookups.length > 0 && (
                <span>Read from your ledger: {[...new Set(answer.lookups)].map((n) => LOOKUP_LABEL[n] ?? n).join(", ")}</span>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
