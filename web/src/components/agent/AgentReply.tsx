"use client";

import Link from "next/link";
import RichText, { plainText } from "@/components/agent/RichText";
import SpeakButton from "@/components/sarvam/SpeakButton";
import Button from "@/components/ui/Button";
import type { Message } from "@/hooks/useAgent";
import type { Card } from "@/lib/sarvam/agent";
import s from "./agent.module.scss";

type Reply = Extract<Message, { role: "gullak" }>;

type Props = {
  message: Reply;
  apiKey: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onUndo: () => void;
};

function LedgerCard({ card }: { card: Card }) {
  return (
    <div className={s.card}>
      <h3>{card.title}</h3>
      {card.link && (
        <Link href={card.link.href} className={s.open}>
          {card.link.label}
        </Link>
      )}
      <ul className={card.tiles ? s.tiles : s.rows}>
        {card.rows.map((row, i) => (
          <li key={`${row.label}-${i}`} className={row.warn ? s.warn : undefined}>
            <span className={s.rowLabel}>
              {row.label}
              {row.sub && <small>{row.sub}</small>}
            </span>
            <b>{row.value}</b>
            {row.pct !== undefined && (
              <span className={s.bar} aria-hidden="true">
                <i style={{ width: `${row.pct}%` }} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const SETTLED = { done: "Done", cancelled: "Not confirmed, nothing changed", undone: "Undone" };

export default function AgentReply({ message, apiKey, busy, onConfirm, onCancel, onUndo }: Props) {
  const { text, cards, actions, state, outcomes } = message;
  const danger = actions.some((a) => a.danger);
  const canUndo = state === "done" && outcomes?.some((o) => o.undo);

  return (
    <div className={s.reply}>
      {cards.map((card, i) => (
        <LedgerCard key={i} card={card} />
      ))}
      {text && <RichText text={text} />}

      {actions.length > 0 && (
        <div className={`${s.action} ${danger ? s.danger : ""}`} role="group" aria-label="Proposed change">
          {actions.map((action) => (
            <div key={action.id}>
              <h3>{action.title}</h3>
              <ul>
                {action.lines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
          {state === "waiting" || state === "working" ? (
            <div className={s.buttons}>
              <Button size="sm" onClick={onConfirm} disabled={busy}>
                {state === "working" ? "Working…" : danger ? "Yes, delete" : "Confirm"}
              </Button>
              <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
                Cancel
              </Button>
            </div>
          ) : (
            <p className={s.settled}>
              {state && SETTLED[state]}
              {canUndo && (
                <button type="button" onClick={onUndo} disabled={busy}>
                  Undo
                </button>
              )}
            </p>
          )}
          {state === "done" &&
            outcomes?.flatMap((o) => o.lines).map((line, i) => (
              <p key={i} className={s.outcome}>
                ✓ {line.replace(/\be\d+ /g, "")}
              </p>
            ))}
        </div>
      )}

      {text && apiKey && <SpeakButton key={text} apiKey={apiKey} text={plainText(text)} />}
    </div>
  );
}
