import { toISO } from "../plan";

export type Args = Record<string, unknown>;

export type CardRow = { label: string; value: string; sub?: string; pct?: number; warn?: boolean };
/** What the ledger returned, drawn by the app so figures never pass through the model. */
export type Card = { title: string; rows: CardRow[]; tiles?: boolean; link?: { href: string; label: string } };

export type Outcome = { lines: string[]; undo?: () => Promise<void> };
/** A change the model asked for; nothing happens until the user confirms it. */
export type Action = {
  id: string;
  title: string;
  lines: string[];
  danger?: boolean;
  run: () => Promise<Outcome>;
};

export const rupees = (paise: number) => Math.round(paise / 100);
export const pct = (part: number, whole: number) =>
  whole > 0 ? Math.min(Math.round((part / whole) * 100), 100) : 0;
export const textOf = (value: unknown) => String(value ?? "").trim();

/** Model arguments are untrusted: these return a usable value or throw a reason it can read. */
export function paiseOf(value: unknown): number {
  const amount = Number(value);
  if (!(amount > 0 && amount <= 1e9)) throw new Error("amount must be a positive number of rupees");
  return Math.round(amount * 100);
}

export function dateOf(value: unknown): string {
  const today = toISO(new Date());
  const date = textOf(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && date <= today ? date : today;
}

export function findByName<T extends { name: string }>(list: T[], value: unknown): T | undefined {
  const wanted = textOf(value).toLowerCase().replace(/\s*\((expense|income|saving)\)$/, "");
  if (!wanted) return undefined;
  return (
    list.find((x) => x.name.toLowerCase() === wanted) ?? list.find((x) => x.name.toLowerCase().includes(wanted))
  );
}

export const fn = (name: string, description: string, properties: object = {}, required: string[] = []) => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, required } },
});

export const str = { type: "string" };
export const num = { type: "number" };
