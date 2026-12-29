"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import AgentReply from "@/components/agent/AgentReply";
import Capabilities from "@/components/agent/Capabilities";
import GlancePanel from "@/components/agent/GlancePanel";
import s from "@/components/agent/agent.module.scss";
import ModeSwitch from "@/components/layout/ModeSwitch";
import MicButton from "@/components/sarvam/MicButton";
import { openSettings } from "@/components/settings/SettingsDialog";
import Button from "@/components/ui/Button";
import Icon, { type IconName } from "@/components/ui/Icon";
import { useAgent, ASK_STORAGE } from "@/hooks/useAgent";
import { useChatModel } from "@/hooks/useChatModel";
import { useSarvamKey } from "@/hooks/useSarvamKey";
import { useVoiceMode } from "@/hooks/useVoiceMode";
import { api, type Account, type Dashboard, type GroupRow } from "@/lib/api";
import { money } from "@/lib/format";
import { assess, type Finding } from "@/lib/sarvam/advice";
import { CHAT_MODELS, transcribe } from "@/lib/sarvam/client";

const SUGGESTIONS: { icon: IconName; title: string; text: string }[] = [
  { icon: "wallet", title: "How am I doing?", text: "Is mahine kitna bacha?" },
  { icon: "chart", title: "Break it down", text: "Where did my money go this month?" },
  { icon: "wallet", title: "Can I afford it?", text: "Can I afford a 30000 rupee phone?" },
  { icon: "plus", title: "Add by talking", text: "Aaj Swiggy pe 380 aur auto ko 90" },
  { icon: "goal", title: "Save for something", text: "Start a Goa trip goal of 50000" },
  { icon: "search", title: "Get advice", text: "Review my money: what is wrong and what should I do?" },
];

export default function AgentPage() {
  const { apiKey } = useSarvamKey();
  const { model, saveModel } = useChatModel();
  const chat = useAgent(apiKey);
  const [text, setText] = useState("");
  const [overview, setOverview] = useState<Dashboard | null>(null);
  const [categories, setCategories] = useState<GroupRow[]>([]);
  const [upload, setUpload] = useState<{ name: string; csv: string; accounts: Account[] } | null>(null);
  const [notice, setNotice] = useState("");
  const [seeding, setSeeding] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const busy = Boolean(chat.busy);
  const [attention, setAttention] = useState<Finding[]>([]);
  const voice = useVoiceMode(
    apiKey,
    async (heard) => {
      const reply = await chat.send(heard);
      return reply && { text: reply.text, waiting: reply.actions.length > 0 };
    },
    setNotice,
  );

  /** With no key yet, a tapped suggestion waits in the box. */
  const ask = (value: string) => (apiKey ? void chat.send(value) : setText(value));

  async function approve(id: number) {
    const next = await chat.confirm(id);
    if (voice.state === "confirm") voice.resume({ text: next?.text || "Done.", waiting: Boolean(next?.actions.length) });
  }

  // re-read after every turn, so the panel reflects what was just changed
  useEffect(() => {
    api
      .dashboard()
      .then(async (d) => {
        setCategories(await api.group("category", d.period_start, d.period_end));
        setOverview(d);
        const [summary, budgets, recurring, waiting] = await Promise.all([
          api.moneySummary(6),
          api.budgetStatus(),
          api.recurring(),
          api.transactions({ needs_review: true, limit: 500 }),
        ]);
        const health = assess({ dashboard: d, summary, budgets, recurring, needsReview: waiting.length });
        setAttention(health.findings.filter((f) => f.tone === "fix"));
      })
      .catch((e: Error) => setNotice(e.message));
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
  const last = chat.messages[chat.messages.length - 1];
  const followups = !busy && apiKey && last?.role === "gullak" ? (last.followups ?? []) : [];

  return (
    <div className={s.screen}>
      <header className={s.top}>
        <Link href="/agent/" className={s.mark}>
          <i>G</i> Gullak
        </Link>
        <ModeSwitch mode="agent" dark />
        <div className={s.topActions}>
          {chat.messages.length > 0 && (
            <button type="button" className={s.newChat} onClick={chat.reset} disabled={busy}>
              New chat
            </button>
          )}
          <button type="button" className={s.gear} onClick={openSettings} aria-label="Settings" title="Settings">
            <Icon name="settings" />
          </button>
        </div>
      </header>

      <div className={s.body}>
        <Capabilities onAsk={ask} disabled={busy} />
        <div className={s.column}>
          <div className={s.scroll}>
            <main className={s.thread}>
              {chat.messages.length === 0 && (
                <div className={s.welcome}>
                  <span className={s.orb}>
                    <Icon name="sparkle" size={30} />
                  </span>
                  <h1>
                    Namaste. <em>What shall we do with your money?</em>
                  </h1>
                  <p>
                    Type or speak in your language. Gullak reads your ledger through its own functions, and nothing
                    changes until you confirm it. <Link href="/demo/">Watch the demo</Link>
                  </p>
                  {overview && !empty && (
                    <p className={s.compactBalance}>
                      <b>{money(overview.free_to_spend)}</b> free to spend · {overview.days_left} days left
                    </p>
                  )}
                  {empty && (
                    <div className={s.callout}>
                      <span>Your ledger is empty this month. Attach a bank statement, or try it with sample data.</span>
                      <Button size="sm" onClick={() => void loadDemo()} disabled={seeding}>
                        {seeding ? "Loading…" : "Load demo data"}
                      </Button>
                    </div>
                  )}
                  <div className={s.suggestions}>
                    {SUGGESTIONS.map((x) => (
                      <button key={x.text} type="button" disabled={busy} onClick={() => ask(x.text)}>
                        <span>
                          <Icon name={x.icon} />
                        </span>
                        <b>{x.title}</b>
                        <small>{x.text}</small>
                      </button>
                    ))}
                  </div>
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
                  <div key={m.id} className={s.turn}>
                    <span className={s.avatar} aria-hidden="true">
                      <Icon name="sparkle" size={15} />
                    </span>
                    <AgentReply
                      message={m}
                      apiKey={apiKey}
                      busy={busy}
                      onConfirm={() => void (m.local ? chat.confirmImport(m.id, m.actions[0]) : approve(m.id))}
                      onCancel={() => {
                        chat.cancel(m.id);
                        voice.stop();
                      }}
                      onUndo={() => void chat.undo(m.id, m.outcomes ?? [])}
                    />
                  </div>
                ),
              )}

              {followups.length > 0 && (
                <div className={s.followups}>
                  {followups.map((value) => (
                    <button key={value} type="button" onClick={() => ask(value)}>
                      {value}
                    </button>
                  ))}
                </div>
              )}

              <div aria-live="polite">{chat.busy && <p className={s.typing}>{chat.busy}</p>}</div>
              <div ref={end} />
            </main>
          </div>

          <footer className={s.composer}>
            {!apiKey && (
              <div className={s.keyCard}>
                <p>
                  Add your Sarvam API key to start chatting. No key? Use the{" "}
                  <Link href="/" onClick={() => localStorage.setItem("gullak.mode", "manual")}>
                    dashboard
                  </Link>
                  .
                </p>
                <Button size="sm" type="button" onClick={openSettings}>
                  <Icon name="settings" size={15} />
                  Open Settings
                </Button>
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
            {voice.state !== "off" && (
              <div className={s.voiceBar} role="status">
                <span className={s.pulse} aria-hidden="true" />
                <span>
                  {
                    {
                      listening: "Listening… pause when you finish",
                      thinking: "Thinking…",
                      speaking: "Speaking…",
                      confirm: "Tap Confirm or Cancel to carry on",
                    }[voice.state]
                  }
                </span>
                <button type="button" onClick={voice.stop}>
                  End voice chat
                </button>
              </div>
            )}
            <form className={s.inputBar} onSubmit={submit}>
              <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => void pick(e)} />
              <button
                type="button"
                className={s.iconBtn}
                disabled={busy}
                onClick={() => file.current?.click()}
                aria-label="Attach a CSV bank statement"
                title="Attach a CSV bank statement"
              >
                <Icon name="clip" />
              </button>
              <select
                className={s.modelPick}
                value={model}
                onChange={(e) => saveModel(e.target.value)}
                aria-label="Chat model"
                title={CHAT_MODELS.find((m) => m.id === model)?.hint}
              >
                {CHAT_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <textarea
                className={s.field}
                rows={1}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
                }}
                placeholder={apiKey ? "Ask, or paste bank SMS…" : "Add your key to start"}
                aria-label="Message Gullak"
              />
              <button
                type="button"
                className={s.handsFree}
                disabled={busy || !apiKey || voice.state !== "off"}
                onClick={voice.start}
                title="Talk back and forth without typing"
              >
                Voice chat
              </button>
              <MicButton
                compact
                disabled={busy || !apiKey || voice.state !== "off"}
                onError={setNotice}
                onClip={(audio) => void chat.send(() => transcribe(apiKey, audio, "codemix"))}
              />
              <button type="submit" className={s.sendBtn} disabled={busy || !apiKey || !text.trim()} aria-label="Send">
                <Icon name="send" />
              </button>
            </form>
          </footer>
        </div>
        {overview && !empty && (
          <GlancePanel data={overview} categories={categories} attention={attention} onAsk={ask} disabled={busy} />
        )}
      </div>
    </div>
  );
}
