"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import CategoryPicker from "@/components/ui/CategoryPicker";
import { money } from "@gullak/core/format";
import type { Category, ReviewRow } from "@/lib/api";
import type { Suggestion } from "@gullak/core/sarvam/capture";
import s from "./review.module.scss";

type Props = {
  rows: ReviewRow[];
  categories: Category[];
  selected: string[];
  suggestions: Record<string, Suggestion>;
  busy: boolean;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onAssign: (categoryId: string, ids?: string[]) => void;
  onDiscard: (id: string) => void;
};

export default function ReviewQueue({
  rows,
  categories,
  selected,
  suggestions,
  busy,
  onToggle,
  onToggleAll,
  onAssign,
  onDiscard,
}: Props) {
  const [bulkCategory, setBulkCategory] = useState("");

  if (rows.length === 0) {
    return (
      <div className={s.panel}>
        <div className={s.empty}>
          Nothing to review. The queue fills up when a statement has an unfamiliar merchant, or when you add
          entries by voice on the ledger.
        </div>
      </div>
    );
  }

  return (
    <div className={s.panel}>
      <div className={s.head}>
        <h2>Waiting for you</h2>
        <span>{rows.length} {rows.length === 1 ? "row" : "rows"}</span>
      </div>

      <div className={s.bulk}>
        <label className="small" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input
            type="checkbox"
            className={s.check}
            checked={selected.length === rows.length && rows.length > 0}
            onChange={onToggleAll}
            aria-label="Select all"
          />
          {selected.length > 0 ? `${selected.length} selected` : "Select all"}
        </label>

        <CategoryPicker
          categories={categories}
          value={bulkCategory}
          onChange={setBulkCategory}
          placeholder="Category for the selected rows…"
          aria-label="Category for the selected rows"
          size="sm"
          className={s.bulkPicker}
        />

        <Button
          size="sm"
          disabled={!bulkCategory || selected.length === 0 || busy}
          onClick={() => {
            onAssign(bulkCategory);
            setBulkCategory("");
          }}
        >
          Apply to {selected.length || 0}
        </Button>
      </div>

      <div className={s.list}>
        {rows.map((row) => {
          const suggested = suggestions[row.id];
          const proposed = row.category_id ?? suggested?.categoryId ?? row.suggested_category_id ?? "";
          return (
            <div key={row.id} className={s.row}>
              <input
                type="checkbox"
                className={s.check}
                checked={selected.includes(row.id)}
                onChange={() => onToggle(row.id)}
                aria-label={`Select ${row.merchant}`}
              />

              <div className={s.main}>
                <b>{row.merchant}</b>
                <span title={row.note}>{row.note || "no description"}</span>
              </div>

              <div className={s.cat}>
                <CategoryPicker
                  categories={categories}
                  value={proposed}
                  emptyLabel="Uncategorised"
                  size="sm"
                  aria-label={`Category for ${row.merchant}`}
                  onChange={(id) => onAssign(id, [row.id])}
                />
              </div>

              <div className={s.amount}>
                {row.direction === "credit" ? "+" : "−"}
                {money(row.amount)}
              </div>

              <div className={s.actions}>
                {suggested ? (
                  <span className={s.suggest}>Sarvam {Math.round(suggested.confidence * 100)}%</span>
                ) : (
                  proposed && <span className={s.suggest}>suggested</span>
                )}
                <Button size="sm" disabled={!proposed || busy} onClick={() => onAssign(proposed, [row.id])}>
                  Confirm
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  aria-label={`Discard ${row.merchant}`}
                  onClick={() => window.confirm(`Delete ${row.merchant} from the ledger?`) && onDiscard(row.id)}
                >
                  ✕
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
