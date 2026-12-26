import type { Dashboard, GroupRow } from "@/lib/api";

export const KEY_STORAGE = "gullak.sarvam_key";

const rupees = (paise: number) => Math.round(paise / 100);
const top = (rows: GroupRow[]) =>
  [...rows]
    .sort((a, b) => b.total - a.total)
    .slice(0, 12)
    .map((r) => ({ name: r.label, rupees: rupees(r.total), times: r.count }));

/** The model only explains: every figure it sees is computed by Gullak, in rupees. */
export async function askGullak(
  apiKey: string,
  question: string,
  d: Dashboard,
  categories: GroupRow[],
  merchants: GroupRow[],
): Promise<string> {
  const ledger = {
    period: d.period_label,
    days_left: d.days_left,
    income: rupees(d.income),
    spent: rupees(d.spent),
    invested: rupees(d.invested),
    free_to_spend: rupees(d.free_to_spend),
    spend_by_category: top(categories),
    spend_by_merchant: top(merchants),
    goals: d.goals.map((g) => ({ name: g.name, target: rupees(g.target), saved: rupees(g.contributed), progress_pct: Math.round(g.progress_pct) })),
    due_soon: d.due_soon.map((x) => ({ name: x.merchant, rupees: rupees(x.amount), due: x.due })),
  };
  const res = await fetch("https://api.sarvam.ai/v2/chat/completions", {
    method: "POST",
    headers: { "api-subscription-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "sarvam-105b-conversations",
      temperature: 0.2,
      max_tokens: 500,
      messages: [
        {
          role: "system",
          content:
            "You are Gullak, a friendly money assistant in India. Answer only from the ledger JSON; amounts are in rupees. " +
            "If the ledger does not have the answer, say so. Reply in the same language and script as the question, " +
            "in at most 3 short sentences, plain text without markdown.\n\nLedger: " +
            JSON.stringify(ledger),
        },
        { role: "user", content: question },
      ],
    }),
  });
  if (res.status === 401 || res.status === 403) throw new Error("Sarvam rejected the API key.");
  if (res.status === 402) throw new Error("Out of Sarvam credits.");
  if (!res.ok) throw new Error(`Sarvam error ${res.status}. Try again.`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content?.trim() || "No answer came back. Try again.";
}
