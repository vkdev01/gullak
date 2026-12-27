"use client";

import { useCategories } from "@gullak/core/hooks/useCategories";
import { CONFIDENT, unknownRows, useReview } from "@gullak/core/hooks/useReview";
import { useSarvamKey } from "@gullak/core/hooks/useSarvamKey";
import ReviewQueue from "@/components/review/ReviewQueue";
import KeyPrompt from "@/components/sarvam/KeyPrompt";
import sarvam from "@/components/sarvam/sarvam.module.scss";
import Button from "@/components/ui/Button";
import s from "./page.module.scss";

export default function ReviewPage() {
  const { leaves } = useCategories();
  const review = useReview();
  const { apiKey } = useSarvamKey();
  const unknown = unknownRows(review.rows, review.suggestions).length;
  const confident = review.rows.filter((r) => (review.suggestions[r.id]?.confidence ?? 0) >= CONFIDENT).length;

  return (
    <main className={s.page}>
      <header className={s.header}>
        <h1>Review queue</h1>
        <p>
          Proposed entries and rows nothing could categorise with confidence. Nothing here is final until you confirm
          it.
        </p>
      </header>

      {review.error && <p className={s.error}>{review.error}</p>}

      {(unknown > 0 || confident > 0) && (
        <section className={sarvam.panel}>
          <h2 className={sarvam.title}>Categorise with Sarvam</h2>
          <p className={sarvam.hint}>
            Sends these merchant names and descriptions to Sarvam 105B. You still confirm every suggestion.
          </p>
          <KeyPrompt />
          {apiKey && (
            <div className={sarvam.row}>
              {unknown > 0 && (
                <Button size="sm" disabled={review.busy} onClick={() => void review.suggest(apiKey, leaves)}>
                  {review.busy ? "Working…" : `Suggest categories for ${unknown}`}
                </Button>
              )}
              {confident > 0 && (
                <Button size="sm" variant="ghost" disabled={review.busy} onClick={() => void review.acceptConfident()}>
                  Accept {confident} confident
                </Button>
              )}
            </div>
          )}
        </section>
      )}

      {review.loading ? (
        <p className="small muted">Loading…</p>
      ) : (
        <ReviewQueue
          rows={review.rows}
          categories={leaves}
          selected={review.selected}
          suggestions={review.suggestions}
          busy={review.busy}
          onToggle={review.toggle}
          onToggleAll={review.toggleAll}
          onAssign={review.assign}
          onDiscard={(id) => void review.discard(id)}
        />
      )}
    </main>
  );
}
