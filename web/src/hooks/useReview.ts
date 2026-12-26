"use client";

import { useCallback, useEffect, useState } from "react";
import { api, type ReviewRow } from "@/lib/api";
import { suggestCategories, type CategoryChoice, type Suggestion } from "@/lib/sarvam/capture";

export const CONFIDENT = 0.7;

/** Rows nothing has proposed a category for; only these are worth asking Sarvam about. */
export const unknownRows = (rows: ReviewRow[], suggestions: Record<string, Suggestion>) =>
  rows.filter((r) => !r.category_id && !r.suggested_category_id && !suggestions[r.id]);

export function useReview() {
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<Record<string, Suggestion>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.review());
      setSelected([]);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const toggle = useCallback((id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const toggleAll = useCallback(() => {
    setSelected((prev) => (prev.length === rows.length ? [] : rows.map((r) => r.id)));
  }, [rows]);

  /** Runs one change against the ledger, then re-reads the queue. */
  const change = useCallback(
    async (work: () => Promise<unknown>) => {
      setBusy(true);
      try {
        await work();
        await reload();
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [reload],
  );

  const assign = useCallback(
    async (categoryId: string, ids?: string[]) => {
      const target = ids ?? selected;
      if (target.length === 0) return;
      await change(() => api.bulkCategorise(target, categoryId));
    },
    [selected, change],
  );

  const discard = useCallback((id: string) => change(() => api.deleteTransaction(id)), [change]);

  const acceptConfident = useCallback(
    () =>
      change(async () => {
        const byCategory = new Map<string, string[]>();
        for (const row of rows) {
          const s = suggestions[row.id];
          if (s && s.confidence >= CONFIDENT) {
            byCategory.set(s.categoryId, [...(byCategory.get(s.categoryId) ?? []), row.id]);
          }
        }
        for (const [categoryId, ids] of byCategory) await api.bulkCategorise(ids, categoryId);
      }),
    [rows, suggestions, change],
  );

  const suggest = useCallback(
    async (apiKey: string, categories: CategoryChoice[]) => {
      setBusy(true);
      setError(null);
      try {
        const unknown = unknownRows(rows, suggestions);
        for (let i = 0; i < unknown.length; i += 25) {
          const found = await suggestCategories(apiKey, unknown.slice(i, i + 25), categories);
          setSuggestions((prev) => ({ ...prev, ...found }));
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [rows, suggestions],
  );

  return {
    rows,
    selected,
    suggestions,
    loading,
    busy,
    error,
    toggle,
    toggleAll,
    assign,
    discard,
    suggest,
    acceptConfident,
    reload,
  };
}
