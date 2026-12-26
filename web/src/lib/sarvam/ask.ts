import type { BudgetStatus, Category, Dashboard, GroupRow, Household } from "../api/types";
import { previousPeriod, toISO } from "../plan";
import { chat, type ChatMessage, type ToolCall } from "./client";

/** The reads the model may call; nothing here can change the ledger. */
export type LedgerReader = {
  dashboard: () => Promise<Dashboard>;
  household: () => Promise<Household>;
  budgetStatus: () => Promise<BudgetStatus[]>;
  categories: () => Promise<Category[]>;
  group: (by: "category" | "merchant", start?: string, end?: string) => Promise<GroupRow[]>;
};

export type Answer = { text: string; lookups: string[] };

const rupees = (paise: number) => Math.round(paise / 100);

const tool = (name: string, description: string, properties: object = {}, required: string[] = []) => ({
  type: "function",
  function: { name, description, parameters: { type: "object", properties, required } },
});

const TOOLS = [
  tool("get_overview", "Income, spending, money saved, money invested and free-to-spend for the current period."),
  tool(
    "get_spending",
    "Spending totals grouped by category or merchant. By category it also returns group_totals, such as all of Food.",
    {
      group_by: { type: "string", enum: ["category", "merchant"] },
      period: { type: "string", enum: ["this_period", "last_period", "last_90_days"] },
    },
    ["group_by", "period"],
  ),
  tool("get_goals_and_bills", "Savings goals with progress, and bills due soon."),
  tool("get_budgets", "Each budget: allocated, spent, remaining, pace and daily allowance."),
];

/** Parent totals are worked out here so the model never has to add figures up. */
function groupTotals(rows: GroupRow[], categories: Category[]) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const category = categories.find((c) => c.id === row.key);
    const parent = categories.find((c) => c.id === category?.parent_id) ?? category;
    const name = parent?.name ?? row.label;
    totals.set(name, (totals.get(name) ?? 0) + row.total);
  }
  return [...totals].map(([name, total]) => ({ name, rupees: rupees(total) }));
}

async function range(ledger: LedgerReader, period: string): Promise<[string, string]> {
  const now = await ledger.dashboard();
  if (period === "last_period") {
    const { cycle_start_day } = await ledger.household();
    const last = previousPeriod(cycle_start_day, now.period_start);
    return [last.start, last.end];
  }
  if (period === "last_90_days") {
    const from = new Date();
    from.setDate(from.getDate() - 89);
    return [toISO(from), toISO(new Date())];
  }
  return [now.period_start, now.period_end];
}

export async function runTool(ledger: LedgerReader, call: ToolCall): Promise<unknown> {
  let args: { group_by?: string; period?: string } = {};
  try {
    args = JSON.parse(call.function.arguments || "{}") ?? {};
  } catch {
    return { error: "arguments were not valid JSON" };
  }
  switch (call.function.name) {
    case "get_overview": {
      const d = await ledger.dashboard();
      return {
        period: d.period_label,
        days_left: d.days_left,
        income: rupees(d.income),
        spent: rupees(d.spent),
        saved_so_far: rupees(d.income - d.spent),
        invested: rupees(d.invested),
        free_to_spend: rupees(d.free_to_spend),
      };
    }
    case "get_spending": {
      const by = args.group_by === "merchant" ? "merchant" : "category";
      const [start, end] = await range(ledger, args.period ?? "this_period");
      const rows = (await ledger.group(by, start, end)).sort((a, b) => b.total - a.total);
      return {
        from: start,
        to: end,
        total: rupees(rows.reduce((sum, r) => sum + r.total, 0)),
        ...(by === "category" ? { group_totals: groupTotals(rows, await ledger.categories()) } : {}),
        top: rows.slice(0, 12).map((r) => ({ name: r.label, rupees: rupees(r.total), times: r.count })),
      };
    }
    case "get_goals_and_bills": {
      const d = await ledger.dashboard();
      return {
        goals: d.goals.map((g) => ({
          name: g.name,
          target: rupees(g.target),
          saved: rupees(g.contributed),
          progress_pct: Math.round(g.progress_pct),
          monthly_target: g.monthly_target ? rupees(g.monthly_target) : null,
          projected_finish: g.projected_finish,
        })),
        due_soon: d.due_soon.map((x) => ({ name: x.merchant, rupees: rupees(x.amount), due: x.due })),
      };
    }
    case "get_budgets":
      return (await ledger.budgetStatus()).map((b) => ({
        name: b.name,
        allocated: rupees(b.allocated),
        spent: rupees(b.spent),
        remaining: rupees(b.remaining),
        status: b.status,
        daily_allowance: rupees(b.daily_allowance),
      }));
    default:
      return { error: `unknown function ${call.function.name}` };
  }
}

export async function askGullak(apiKey: string, question: string, ledger: LedgerReader): Promise<Answer> {
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "You are Gullak, a friendly money assistant in India. Today is " +
        `${toISO(new Date())}. Call the functions to read the user's ledger and use only the figures they return; ` +
        "amounts are in rupees. Quote figures exactly as returned and never add or estimate them yourself. " +
        "If the ledger does not have the answer, say so. Reply in at most 3 short sentences, " +
        "plain text without markdown, in the language and script of the user's question: an English question gets " +
        "an English reply, Hindi typed in English letters gets the same, Tamil script gets Tamil.",
    },
    { role: "user", content: question },
  ];
  const lookups: string[] = [];

  for (let round = 0; round < 4; round++) {
    const reply = await chat(apiKey, messages, {
      tools: TOOLS,
      tool_choice: round === 0 ? "required" : round === 3 ? "none" : "auto",
    });
    if (!reply.tool_calls?.length) {
      const text = reply.content?.trim();
      return { text: text || "No answer came back. Try again.", lookups };
    }
    messages.push({ role: "assistant", content: reply.content ?? "", tool_calls: reply.tool_calls });
    for (const call of reply.tool_calls) {
      lookups.push(call.function.name);
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(await runTool(ledger, call)) });
    }
  }
  return { text: "That needed too many lookups. Try a narrower question.", lookups };
}
