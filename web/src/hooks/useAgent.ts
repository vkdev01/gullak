"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { createAgent, type Action, type Agent, type AgentState, type Card, type Outcome, type Turn } from "@/lib/sarvam/agent";
import { MODEL_STORAGE } from "@/lib/sarvam/client";

/** Where the dashboard leaves a question for the assistant to pick up. */
export const ASK_STORAGE = "gullak.ask";

export type Message =
  | { id: number; role: "user"; text: string }
  | {
      id: number;
      role: "gullak";
      text: string;
      cards: Card[];
      actions: Action[];
      state?: "waiting" | "working" | "done" | "cancelled" | "undone";
      outcomes?: Outcome[];
      followups?: string[];
      /** A statement import: run by the app itself, not through the model. */
      local?: boolean;
    }
  | { id: number; role: "error"; text: string };

export const CHAT_STORAGE = "gullak.chat";

// outlives the page, so switching to the dashboard and back keeps the conversation
const session: { key: string; agent: Agent | null; messages: Message[] } = { key: "", agent: null, messages: [] };
let nextId = 1;
let restored = false;

function stored(): { messages: Message[]; agent?: AgentState } {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_STORAGE) ?? "null");
    if (Array.isArray(saved?.messages)) return saved;
  } catch {
    // a damaged chat is not worth a broken page
  }
  return { messages: [] };
}

/** Functions cannot be stored, so a restored change can be read but no longer run or undone. */
function restore() {
  if (restored) return;
  restored = true;
  session.messages = stored().messages.map((m) =>
    m.role === "gullak" && (m.state === "waiting" || m.state === "working") ? { ...m, state: "cancelled" } : m,
  );
  nextId = Math.max(0, ...session.messages.map((m) => m.id)) + 1;
}

function save() {
  localStorage.setItem(
    CHAT_STORAGE,
    JSON.stringify({ messages: session.messages.slice(-40), agent: session.agent?.state() ?? stored().agent }),
  );
}

export function useAgent(apiKey: string) {
  const [messages, setMessages] = useState<Message[]>(session.messages);
  const [busy, setBusy] = useState("");
  const locked = useRef(false);

  const update = useCallback((change: (list: Message[]) => Message[]) => {
    session.messages = change(session.messages);
    setMessages(session.messages);
    save();
  }, []);

  useEffect(() => {
    restore();
    setMessages(session.messages);
  }, []);

  const agent = () => {
    if (!session.agent || session.key !== apiKey) {
      // read per turn, so a change applies without losing the conversation
      session.agent = createAgent(apiKey, api, () => localStorage.getItem(MODEL_STORAGE) ?? "", stored().agent);
      session.key = apiKey;
    }
    return session.agent;
  };

  const patch = (id: number, change: Partial<Extract<Message, { role: "gullak" }>>) =>
    update((list) => list.map((m) => (m.id === id && m.role === "gullak" ? { ...m, ...change } : m)));

  const say = (turn: Turn) => {
    const id = nextId++;
    update((list) => [...list, { id, role: "gullak", ...turn, state: turn.actions.length ? "waiting" : undefined }]);
    return { id, ...turn };
  };

  const closePending = () =>
    update((list) =>
      list.map((m) => (m.role === "gullak" && m.state === "waiting" ? { ...m, state: "cancelled" } : m)),
    );

  /** One request at a time: the conversation history cannot take two at once. */
  async function exclusively<T>(label: string, work: () => Promise<T>): Promise<T | undefined> {
    if (locked.current) return;
    locked.current = true;
    setBusy(label);
    try {
      return await work();
    } catch (e) {
      update((list) => [...list, { id: nextId++, role: "error", text: (e as Error).message }]);
    } finally {
      locked.current = false;
      setBusy("");
    }
  }

  const send = (source: string | (() => Promise<string>)) =>
    exclusively(typeof source === "string" ? "Thinking…" : "Listening back…", async () => {
      const text = (typeof source === "string" ? source : await source()).trim();
      if (!text) return;
      closePending();
      update((list) => [...list, { id: nextId++, role: "user", text }]);
      setBusy("Thinking…");
      return say(await agent().send(text));
    });

  const confirm = (id: number) =>
    exclusively("Working…", async () => {
      patch(id, { state: "working" });
      const { outcomes, turn } = await agent().confirm();
      // nothing to run means the conversation that proposed it is gone, e.g. the key changed
      patch(id, outcomes.length ? { state: "done", outcomes } : { state: "cancelled" });
      if (turn.text || turn.cards.length || turn.actions.length) return say(turn);
    });

  const cancel = (id: number) => {
    if (locked.current) return;
    session.agent?.cancel();
    patch(id, { state: "cancelled" });
  };

  const undo = (id: number, outcomes: Outcome[]) =>
    exclusively("Undoing…", async () => {
      for (const outcome of outcomes) await outcome.undo?.();
      session.agent?.undone();
      patch(id, { state: "undone" });
    });

  /** Statement import needs no model: preview, show what will happen, then commit. */
  const importStatement = (filename: string, csv: string, account: { id: string; name: string }) =>
    exclusively("Reading the statement…", async () => {
      closePending();
      session.agent?.cancel();
      const { batch, rows } = await api.previewImport({ account_id: account.id, filename, csv });
      const fresh = rows.filter((r) => !r.is_duplicate);
      const spent = fresh.filter((r) => r.direction === "debit").reduce((sum, r) => sum + r.amount, 0);
      const action: Action = {
        id: batch.id,
        title: `Import ${fresh.length} rows into ${account.name}`,
        lines: [
          `${money(spent)} money out`,
          `${batch.duplicate_count} already in the ledger, skipped`,
          `${batch.review_count} will wait in Review for a category`,
          ...batch.warnings,
        ],
        run: async () => {
          const done = await api.commitImport(batch.id);
          return {
            lines: [`Imported ${done.imported_count} rows from ${filename}`],
            undo: async () => {
              await api.undoImport(batch.id);
            },
          };
        },
      };
      update((list) => [
        ...list,
        { id: nextId++, role: "user", text: `📎 ${filename}` },
        { id: nextId++, role: "gullak", text: "", cards: [], actions: [action], state: "waiting", local: true },
      ]);
    });

  const confirmImport = (id: number, action: Action) =>
    exclusively("Importing…", async () => {
      patch(id, { state: "working" });
      try {
        patch(id, { state: "done", outcomes: [await action.run()] });
      } catch (e) {
        patch(id, { state: "waiting" });
        throw e;
      }
    });

  const reset = () => {
    if (locked.current) return;
    session.agent = null;
    localStorage.removeItem(CHAT_STORAGE);
    update(() => []);
  };

  return { messages, busy, send, confirm, cancel, undo, importStatement, confirmImport, reset };
}
