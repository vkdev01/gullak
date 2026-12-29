import type { BudgetStatus, Dashboard, MoneySummary, Series } from "../api/types";
import { money } from "../format";

export type Finding = { tone: "good" | "fix" | "tip"; title: string; detail: string };
export type PlanStep = { label: string; amount: number; why: string }; // paise

export type Health = {
  expectedIncome: number;
  averageSpend: number;
  surplus: number;
  emergencyMonths: number | null;
  findings: Finding[];
  plan: PlanStep[];
  benchmark: { needs: number; wants: number; save: number } | null;
};

type Input = {
  dashboard: Dashboard;
  summary: MoneySummary;
  budgets: BudgetStatus[];
  recurring: Series[];
  needsReview: number;
};

/** Can a purchase be paid for without touching bills, savings plans or the emergency cushion? */
export function afford(price: number, d: Dashboard, summary: MoneySummary, health: Health) {
  const cushion = health.averageSpend * 3;
  const spare = Math.max(summary.liquid - summary.owed - cushion, 0);
  const free = Math.max(d.free_to_spend, 0);
  const verdict: "yes" | "from_savings" | "not_now" = price <= free ? "yes" : price <= free + spare ? "from_savings" : "not_now";
  const short = Math.max(price - free, 0);
  return {
    verdict,
    price,
    free,
    leftAfter: Math.max(free - price, 0),
    perDayAfter: d.days_left > 0 ? Math.max(free - price, 0) / d.days_left : 0,
    fromSavings: verdict === "from_savings" ? short : 0,
    cushion,
    monthsToSave: verdict !== "yes" && health.surplus > 0 ? Math.ceil(short / health.surplus) : null,
  };
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const hundred = (paise: number) => Math.round(paise / 10_000) * 10_000;

/** What free-to-spend is planned against: this period's income, or last period's until salary lands. */
export const incomeBase = (d: Dashboard) =>
  d.free_to_spend + d.spent + d.invested + d.committed + d.savings_due + d.budgeted_remaining;

/** Every figure and verdict is worked out here; the model only explains them. */
export function assess({ dashboard: d, summary, budgets, recurring, needsReview }: Input): Health {
  const past = summary.periods.slice(1).filter((p) => p.income > 0 || p.spent > 0);
  const expectedIncome = d.income || Math.max(incomeBase(d), 0) || mean(past.map((p) => p.income));
  const spentBefore = past.filter((p) => p.spent > 0);
  const averageSpend = spentBefore.length ? mean(spentBefore.map((p) => p.spent)) : d.spent;
  // without any spending on record, a surplus would just be the whole salary
  const known = averageSpend > 0;
  const surplus = known ? Math.max(expectedIncome - averageSpend, 0) : expectedIncome;
  const emergencyMonths = known ? Math.round((summary.liquid / averageSpend) * 10) / 10 : null;
  const findings: Finding[] = [];
  const add = (tone: Finding["tone"], title: string, detail: string) => findings.push({ tone, title, detail });

  if (d.income === 0 && expectedIncome > 0) {
    add(
      "tip",
      "Salary not recorded this period",
      `Free to spend assumes ${money(expectedIncome)} income, as last period. Add it when it arrives.`,
    );
  } else if (expectedIncome === 0) {
    add("fix", "No income recorded", "Add your salary so a plan can be worked out.");
  }

  if (!known) {
    add(
      "fix",
      "No spending recorded yet",
      `Import a statement so advice fits your life. ${money(summary.liquid)} is in cash and bank; the plan uses the 50/30/20 guideline.`,
    );
  }

  if (expectedIncome > 0 && known) {
    const rate = Math.round((surplus / expectedIncome) * 100);
    if (rate >= 20) add("good", `Saving rate about ${rate}%`, "At or above the usual 20% guideline.");
    else add("fix", `Saving rate about ${rate}%`, `Aim for 20%, which is ${money(expectedIncome * 0.2)} a period.`);
  }

  if (summary.owed > 0) {
    add("fix", `Card dues of ${money(summary.owed)}`, "Pay in full before investing: card interest beats any return.");
  }

  if (emergencyMonths !== null) {
    if (emergencyMonths < 3) {
      add("fix", `Emergency fund: ${emergencyMonths} months`, `Build up to 3–6 months, at least ${money(averageSpend * 3)}.`);
    } else if (emergencyMonths > 9) {
      add("tip", `${emergencyMonths} months of spending sits idle`, `Keep about ${money(averageSpend * 6)} handy and put the rest to work.`);
    } else {
      add("good", `Emergency fund: ${emergencyMonths} months`, "Within the usual 3–6 month cushion or better.");
    }
  }

  if (summary.investments === 0) add("fix", "Nothing invested yet", "Start small: a PPF, RD or index-fund SIP.");
  else add("good", `${money(summary.investments)} invested`, "Keep the monthly instalments going.");

  const over = budgets.filter((b) => b.status === "over");
  const risky = budgets.filter((b) => b.status === "at_risk");
  if (!budgets.length) add("fix", "No budgets set", "One overall monthly budget is enough to start.");
  else if (over.length) add("fix", `Over budget: ${over.map((b) => b.name).join(", ")}`, `By ${money(over.reduce((s, b) => s - b.remaining, 0))} in total.`);
  else if (risky.length) add("tip", `Running fast: ${risky.map((b) => b.name).join(", ")}`, "Slow down to stay inside the budget.");
  else add("good", "All budgets on track", "Nothing is over.");

  if (!d.goals.length) add("tip", "No savings goals", "Name a goal with an amount, so saving has a target.");

  // rent, loans and instalments recur but are not something to "check you still need"
  const subscriptions = recurring.filter((r) => r.is_subscription && !/rent|emi|loan|sip|insurance/i.test(r.merchant));
  if (subscriptions.length) {
    add(
      "tip",
      `Recurring payments of ${money(subscriptions.reduce((s, r) => s + r.expected_amount, 0))}`,
      `Check you still need: ${subscriptions.slice(0, 4).map((r) => r.merchant).join(", ")}.`,
    );
  }

  if (needsReview) add("fix", `${needsReview} entries need review`, "Categorise them so the figures are right.");

  for (const insight of d.insights.slice(0, 2)) {
    add(insight.severity === "warn" ? "fix" : "good", insight.title, "Compared with the same point last period.");
  }

  const plan: PlanStep[] = [];
  let left = surplus;
  const step = (label: string, amount: number, why: string) => {
    const share = Math.min(hundred(amount), left);
    if (share <= 0) return;
    plan.push({ label, amount: share, why });
    left -= share;
  };
  step("Clear card dues", summary.owed, "costs the most interest");
  if (known) {
    const gap = Math.max(averageSpend * 6 - summary.liquid, 0);
    step("Emergency fund", Math.min(gap, left * 0.5), "savings account, sweep FD or liquid fund");
    step("Goals within 3 years", d.goals.length ? left * 0.3 : 0, "RD or FD");
    step("Long-term investing", left * 0.8, "PPF, NPS or an index-fund SIP for 5+ years");
    step("Buffer", left, "for surprises");
  } else {
    step("Needs", expectedIncome * 0.5, "rent, groceries, bills, EMIs");
    step("Wants", expectedIncome * 0.3, "dining, shopping, fun");
    step("Emergency fund", expectedIncome * 0.1, "savings account, sweep FD or liquid fund");
    step("Long-term investing", left, "PPF, NPS or an index-fund SIP for 5+ years");
  }

  return {
    expectedIncome,
    averageSpend,
    surplus,
    emergencyMonths,
    findings,
    plan,
    benchmark: expectedIncome
      ? { needs: expectedIncome * 0.5, wants: expectedIncome * 0.3, save: expectedIncome * 0.2 }
      : null,
  };
}
