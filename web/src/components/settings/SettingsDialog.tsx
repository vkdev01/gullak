"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { MODE_STORAGE, type Mode } from "@/components/layout/ModeSwitch";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import { useChatModel } from "@gullak/core/hooks/useChatModel";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";
import { isDemoMode, resetDemoData } from "@/lib/api";
import { CHAT_MODELS, identify } from "@gullak/core/sarvam/client";
import s from "./settings.module.scss";

const OPEN = "gullak:settings";

/** Lets any screen open the one dialog mounted by the app shell. */
export const openSettings = () => window.dispatchEvent(new Event(OPEN));

export default function SettingsDialog() {
  const { apiKey, saveKey } = useSarvamKey();
  const { model, saveModel } = useChatModel();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<Mode>("agent");
  const [check, setCheck] = useState<{ ok?: boolean; text: string } | null>(null);

  useEffect(() => {
    const show = () => {
      setDraft("");
      setCheck(null);
      setMode(localStorage.getItem(MODE_STORAGE) === "manual" ? "manual" : "agent");
      setOpen(true);
    };
    window.addEventListener(OPEN, show);
    return () => window.removeEventListener(OPEN, show);
  }, []);

  async function test(key: string) {
    setCheck({ text: "Checking…" });
    try {
      await identify(key, "नमस्ते");
      setCheck({ ok: true, text: "The key works." });
    } catch (e) {
      setCheck({ ok: false, text: (e as Error).message });
    }
  }

  const chooseMode = (value: Mode) => {
    localStorage.setItem(MODE_STORAGE, value);
    setMode(value);
  };

  return (
    <Dialog open={open} onClose={() => setOpen(false)} className={s.root}>
      <div className={s.scrim} aria-hidden="true" />
      <div className={s.wrap}>
        <DialogPanel className={s.panel}>
          <div className={s.head}>
            <DialogTitle className={s.title}>Settings</DialogTitle>
            <button type="button" className={s.close} onClick={() => setOpen(false)} aria-label="Close settings">
              ✕
            </button>
          </div>

          <section className={s.section}>
            <h3>
              <Icon name="sparkle" size={16} /> Assistant key
            </h3>
            <p>
              Your Sarvam API key powers the assistant, voice and translation. It is stored in this browser and sent only
              to Sarvam.
            </p>
            {apiKey ? (
              <div className={s.saved}>
                <code>••••••••{apiKey.slice(-4)}</code>
                <Button size="sm" variant="ghost" onClick={() => void test(apiKey)}>
                  Test
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    saveKey("");
                    setCheck(null);
                  }}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <form
                className={s.form}
                onSubmit={(e) => {
                  e.preventDefault();
                  saveKey(draft);
                  setDraft("");
                  void test(draft.trim());
                }}
              >
                <input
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
              </form>
            )}
            <div className={s.status} aria-live="polite">
              {check && <span className={check.ok === false ? s.bad : check.ok ? s.good : undefined}>{check.text}</span>}
              <a href="https://indus.sarvam.ai/key-management" target="_blank" rel="noreferrer">
                Get a key
              </a>
            </div>
          </section>

          <section className={s.section}>
            <h3>
              <Icon name="chart" size={16} /> Chat model
            </h3>
            <div className={s.choice} role="radiogroup" aria-label="Chat model">
              {CHAT_MODELS.map((m) => (
                <button key={m.id} type="button" role="radio" aria-checked={model === m.id} onClick={() => saveModel(m.id)}>
                  <b>{m.name}</b>
                  <small>{m.hint}</small>
                </button>
              ))}
            </div>
          </section>

          <section className={s.section}>
            <h3>
              <Icon name="dashboard" size={16} /> Start with
            </h3>
            <div className={s.choice} role="radiogroup" aria-label="View to open Gullak with">
              {(
                [
                  ["agent", "Assistant", "Ask and do things by chat"],
                  ["manual", "Dashboard", "Work through the screens yourself"],
                ] as const
              ).map(([value, label, hint]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={mode === value}
                  onClick={() => chooseMode(value)}
                >
                  <b>{label}</b>
                  <small>{hint}</small>
                </button>
              ))}
            </div>
          </section>

          {isDemoMode() && (
            <section className={s.section}>
              <h3>
                <Icon name="ledger" size={16} /> Demo data
              </h3>
              <p>Everything in this demo lives in your browser.</p>
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  if (!window.confirm("Delete everything you have added to this demo?")) return;
                  await resetDemoData();
                  window.location.reload();
                }}
              >
                Reset demo data
              </Button>
            </section>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
