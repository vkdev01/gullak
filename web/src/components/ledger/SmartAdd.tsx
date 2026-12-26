"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import KeyPrompt from "@/components/sarvam/KeyPrompt";
import MicButton from "@/components/sarvam/MicButton";
import s from "@/components/sarvam/sarvam.module.scss";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Select from "@/components/ui/Select";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";
import { api, type Account, type Category, type Txn } from "@/lib/api";
import { money, shortDate, todayISO } from "@gullak/core/format";
import { matchMerchant } from "@gullak/core/merchants";
import { parseSpoken } from "@gullak/core/sarvam/capture";
import { transcribe } from "@gullak/core/sarvam/client";

type Props = {
  accounts: Account[];
  categories: Category[];
  preferredAccountId?: string;
  onAdded: (rows: Txn[]) => void;
};

export default function SmartAdd({ accounts, categories, preferredAccountId, onAdded }: Props) {
  const { apiKey } = useSarvamKey();
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [added, setAdded] = useState<Txn[]>([]);
  const [open, setOpen] = useState(false);
  const spending = accounts.filter((a) => a.kind !== "investment");
  const accountId = chosen || preferredAccountId || spending[0]?.id || accounts[0]?.id || "";

  if (accounts.length === 0) return null;

  async function capture(utterance: string) {
    const leaves = categories.filter((c) => c.parent_id);
    setStatus("Reading what you said…");
    const [entries, rules] = await Promise.all([parseSpoken(apiKey, utterance, todayISO(), leaves), api.rules()]);
    if (entries.length === 0) throw new Error("No amount found. Say something like “Swiggy pe 380”.");

    const rows: Txn[] = [];
    try {
      for (const entry of entries) {
        // The user's rules and the merchant list outrank the model's guess.
        const rule = rules.find((r) => entry.merchant.toLowerCase().includes(r.pattern.toLowerCase()));
        const known = matchMerchant(entry.merchant).category;
        const row = await api.createTransaction({
          account_id: accountId,
          amount: entry.amount,
          direction: entry.direction,
          merchant: entry.merchant,
          occurred_at: entry.date,
          category_id: rule?.category_id ?? leaves.find((c) => c.name === known)?.id ?? entry.categoryId,
          note: entry.note,
          tags: ["sarvam"],
          needs_review: true,
          confidence: entry.confidence,
        });
        rows.push(row);
      }
    } finally {
      if (rows.length) {
        setAdded(rows);
        setText("");
        onAdded(rows);
      }
    }
  }

  async function run(source: () => Promise<string>) {
    setError("");
    setAdded([]);
    try {
      await capture(await source());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setStatus("");
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (text.trim()) void run(async () => text.trim());
  }

  const nameOf = (id: string | null) => categories.find((c) => c.id === id)?.name ?? "uncategorised";

  if (!open) {
    return (
      <p className={s.hint}>
        <button type="button" className={s.link} onClick={() => setOpen(true)}>
          <Icon name="mic" size={14} />
          Speak or type several spends in any language
        </button>
      </p>
    );
  }

  return (
    <section className={s.panel}>
      <h2 className={s.title}>Say it in your language</h2>
      <p className={s.hint}>
        Saaras hears it, Sarvam 105B splits it into entries, and you confirm them in Review.
      </p>
      <KeyPrompt />
      {apiKey && (
        <form className={s.row} onSubmit={submit}>
          <input
            className={s.field}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Aaj Swiggy pe 380 aur auto ko 90"
            aria-label="Describe what you spent, in any language"
          />
          <Select
            variant="bare"
            value={accountId}
            onChange={setChosen}
            aria-label="Account for spoken entries"
            options={accounts.map((a) => ({ value: a.id, label: a.name }))}
          />
          <MicButton
            disabled={Boolean(status)}
            onError={setError}
            onClip={(audio) =>
              void run(async () => {
                setStatus("Listening back…");
                const heard = await transcribe(apiKey, audio, "codemix");
                setText(heard);
                return heard;
              })
            }
          />
          <Button size="sm" type="submit" disabled={Boolean(status) || !text.trim()}>
            Add to Review
          </Button>
        </form>
      )}
      <div aria-live="polite">
        {status && <p className={s.hint}>{status}</p>}
        {error && <p className={s.error}>{error}</p>}
        {added.length > 0 && (
          <>
            <ul className={s.list}>
              {added.map((row) => (
                <li key={row.id} className={s.item}>
                  <span>
                    {row.merchant} · {nameOf(row.category_id)} · {shortDate(row.occurred_at)}
                  </span>
                  <b className="num">
                    {row.direction === "credit" ? "+" : "−"}
                    {money(row.amount)}
                  </b>
                </li>
              ))}
            </ul>
            <Link className={s.link} href="/review/">
              Confirm in Review →
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
