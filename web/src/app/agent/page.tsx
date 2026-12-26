"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import AgentReply from "@/components/agent/AgentReply";
import s from "@/components/agent/agent.module.scss";
import ModeSwitch from "@/components/layout/ModeSwitch";
import MicButton from "@/components/sarvam/MicButton";
import SarvamKey from "@/components/sarvam/SarvamKey";
import Button from "@/components/ui/Button";
import { useAgent, ASK_STORAGE } from "@/hooks/useAgent";
import { useSarvamKey } from "@/hooks/useSarvamKey";
import { api, type Account, type Dashboard } from "@/lib/api";
import { money } from "@/lib/format";
import { transcribe } from "@/lib/sarvam/client";

const SUGGESTIONS = [
  "Is mahine kitna bacha?",
  "Where did my money go this month?",
  "Aaj Swiggy pe 380 aur auto ko 90",
  "Food ke liye 8000 ka budget banao",
  "Start a Goa trip goal of 50000",
  "Show my last 5 Swiggy entries",
];

export default function AgentPage() {
  const { apiKey } = useSarvamKey();
  const chat = useAgent(apiKey);
  const [text, setText] = useState("");
  const [overview, setOverview] = useState<Dashboard | null>(null);
  const [upload, setUpload] = useState<{ name: string; csv: string; accounts: Account[] } | null>(null);
  const [notice, setNotice] = useState("");
  const [seeding, setSeeding] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const busy = Boolean(chat.busy);

  // re-read after every turn, so the strip reflects what was just changed
  useEffect(() => {
    api.dashboard().then(setOverview, (e: Error) => setNotice(e.message));
  }, [chat.messages, seeding]);

  useEffect(() => {
    if (chat.messages.length) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat.messages, chat.busy]);

  // a question typed on the dashboard arrives here
  useEffect(() => {
    const asked = sessionStorage.getItem(ASK_STORAGE);
    if (!asked) return;
    if (!apiKey) {
      setText(asked);
      return;
    }
    sessionStorage.removeItem(ASK_STORAGE);
    setText("");
    void chat.send(asked);
    // runs when the saved key has loaded; chat.send is recreated on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || !apiKey || busy) return;
    void chat.send(text);
    setText("");
  }

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0];
    e.target.value = "";
    if (!chosen) return;
    setNotice("");
    if (chosen.size > 2_000_000) return setNotice("That file is over 2 MB. Export a shorter period.");
    const accounts = (await api.accounts()).filter((a) => a.kind !== "investment");
    if (!accounts.length) return setNotice("Add an account before importing a statement.");
    const statement = { name: chosen.name, csv: await chosen.text(), accounts };
    if (accounts.length === 1) void chat.importStatement(statement.name, statement.csv, accounts[0]);
    else setUpload(statement);
  }

  async function loadDemo() {
    setSeeding(true);
    try {
      await api.seedDemo();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setSeeding(false);
    }
  }

  const empty = overview !== null && overview.spent === 0 && overview.income === 0;

  return (
    <div className={s.screen}>
      <header className={s.top}>
        <Link href="/agent/" className={s.mark}>
          <i>G</i> Gullak
        </Link>
        <ModeSwitch mode="agent" />
        {chat.messages.length > 0 && (
          <button type="button" className={s.newChat} onClick={chat.reset} disabled={busy}>
            New chat
          </button>
        )}
      </header>

      <main className={s.thread}>
        {chat.messages.length === 0 && (
          <div className={s.welcome}>
            <h1>Namaste. What shall we do with your money?</h1>
            <p>
              Ask, add, budget or fix entries by typing or speaking in your language. Gullak reads your ledger through
              its own functions, and nothing changes until you confirm it.
            </p>
            {overview && !empty && (
              <dl className={s.strip}>
                <div>
                  <dt>Free to spend</dt>
                  <dd>{money(overview.free_to_spend)}</dd>
                </div>
                <div>
                  <dt>Spent</dt>
                  <dd>{money(overview.spent)}</dd>
                </div>
                <div>
                  <dt>Days left</dt>
                  <dd>{overview.days_left}</dd>
                </div>
              </dl>
            )}
            {empty && (
              <div className={s.callout}>
                <span>Your ledger is empty this month. Attach a bank statement, or try it with sample data.</span>
                <Button size="sm" variant="ghost" onClick={() => void loadDemo()} disabled={seeding}>
                  {seeding ? "Loading…" : "Load demo data"}
                </Button>
              </div>
            )}
          </div>
        )}

        {chat.messages.map((m) =>
          m.role === "user" ? (
            <p key={m.id} className={s.mine}>
              {m.text}
            </p>
          ) : m.role === "error" ? (
            <p key={m.id} className={s.error} role="alert">
              {m.text}
            </p>
          ) : (
            <AgentReply
              key={m.id}
              message={m}
              apiKey={apiKey}
              busy={busy}
              onConfirm={() => void (m.local ? chat.confirmImport(m.id, m.actions[0]) : chat.confirm(m.id))}
              onCancel={() => chat.cancel(m.id)}
              onUndo={() => void chat.undo(m.id, m.outcomes ?? [])}
            />
          ),
        )}

        <div aria-live="polite">{chat.busy && <p className={s.typing}>{chat.busy}</p>}</div>
        <div ref={end} />
      </main>

      <footer className={s.composer}>
        {!apiKey && (
          <div className={s.keyCard}>
            <p>
              Add your Sarvam API key to talk to Gullak. It stays in this browser. Your messages and the figures they
              need are sent to Sarvam. No key? Use the{" "}
              <Link href="/" onClick={() => localStorage.setItem("gullak.mode", "manual")}>
                dashboard
              </Link>
              .
            </p>
            <SarvamKey />
          </div>
        )}
        {notice && <p className={s.error}>{notice}</p>}
        {upload && (
          <div className={s.chips} role="group" aria-label="Account for the statement">
            <span>Import {upload.name} into:</span>
            {upload.accounts.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setUpload(null);
                  void chat.importStatement(upload.name, upload.csv, a);
                }}
              >
                {a.name}
              </button>
            ))}
            <button type="button" onClick={() => setUpload(null)}>
              Cancel
            </button>
          </div>
        )}
        {apiKey && chat.messages.length === 0 && (
          <div className={s.chips}>
            {SUGGESTIONS.map((suggestion) => (
              <button key={suggestion} type="button" disabled={busy} onClick={() => void chat.send(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
        )}
        <form className={s.inputBar} onSubmit={submit}>
          <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => void pick(e)} />
          <Button
            size="sm"
            variant="ghost"
            type="button"
            disabled={busy}
            onClick={() => file.current?.click()}
            aria-label="Attach a CSV bank statement"
          >
            📎
          </Button>
          <input
            className={s.field}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={apiKey ? "Ask or tell Gullak anything…" : "Add your key to start"}
            aria-label="Message Gullak"
          />
          <MicButton
            disabled={busy || !apiKey}
            onError={setNotice}
            onClip={(audio) => void chat.send(() => transcribe(apiKey, audio, "codemix"))}
          />
          <Button size="sm" type="submit" disabled={busy || !apiKey || !text.trim()}>
            Send
          </Button>
        </form>
        {apiKey && <SarvamKey />}
      </footer>
    </div>
  );
}
