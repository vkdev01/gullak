"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, type Dashboard } from "@/lib/api";
import { askGullak, KEY_STORAGE } from "@/lib/sarvam";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

const field = { flex: 1, minWidth: 0, padding: "10px 12px", borderRadius: 8, border: "1px solid #8886", background: "transparent", color: "inherit", font: "inherit" };

export default function AskGullak({ data }: { data: Dashboard }) {
  const [key, setKey] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setKey(localStorage.getItem(KEY_STORAGE) ?? ""), []);

  async function ask(e: FormEvent) {
    e.preventDefault();
    if (!key.trim() || !question.trim()) return;
    setBusy(true);
    setAnswer("");
    try {
      localStorage.setItem(KEY_STORAGE, key.trim());
      const [categories, merchants] = await Promise.all([
        api.group("category", data.period_start, data.period_end),
        api.group("merchant", data.period_start, data.period_end),
      ]);
      setAnswer(await askGullak(key.trim(), question.trim(), data, categories, merchants));
    } catch (err) {
      setAnswer(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 style={{ fontSize: 18, marginBottom: 4 }}>Ask Gullak</h2>
      <p className="muted small" style={{ marginBottom: 12 }}>
        Ask about your money in any language. Answered by Sarvam 105B from this period&apos;s ledger.
      </p>
      <form onSubmit={ask} style={{ display: "grid", gap: 8 }}>
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Your Sarvam API key (stays in this browser)" aria-label="Sarvam API key" autoComplete="off" style={field} />
        <div style={{ display: "flex", gap: 8 }}>
          <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Is mahine sabse zyada kharcha kahan hua?" aria-label="Your question" style={field} />
          <Button size="sm" type="submit" disabled={busy}>
            {busy ? "Thinking…" : "Ask"}
          </Button>
        </div>
      </form>
      {answer && (
        <p role="status" style={{ marginTop: 14, whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
          {answer}
        </p>
      )}
    </Card>
  );
}
