import type { Dashboard, GroupRow } from "../api/types";
import { shortDate } from "../format";

const rupees = (paise: number) => `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
const TREATS = /swiggy|zomato|coffee|tokai|starbucks|chai/i;

/** English nudges built from ledger arithmetic only; translation happens afterwards. */
export function buildNudges(d: Dashboard, merchants: GroupRow[]): string[] {
  const nudges: string[] = [];

  const treat = merchants
    .filter((m) => TREATS.test(m.label) && m.count >= 3)
    .sort((a, b) => b.total - a.total)[0];
  if (treat) {
    const saving = rupees((treat.total / treat.count) * 2);
    const goal = d.goals.find((g) => g.contributed < g.target);
    nudges.push(
      goal
        ? `Skip two ${treat.label} orders and put ${saving} towards your goal "${goal.name}".`
        : `Skip two ${treat.label} orders this month and keep about ${saving}.`,
    );
  }

  const over = d.budgets.find((b) => b.status === "over") ?? d.budgets.find((b) => b.status === "at_risk");
  if (over) {
    nudges.push(
      over.remaining < 0
        ? `Your ${over.name} budget is over by ${rupees(-over.remaining)}. Pause it for a few days.`
        : `Your ${over.name} budget is running fast. Only ${rupees(over.remaining)} is left.`,
    );
  }

  if (d.days_left > 0 && d.free_to_spend > 0) {
    nudges.push(
      `You can spend about ${rupees(d.free_to_spend / d.days_left)} a day for the next ${d.days_left} days.`,
    );
  }

  const bill = d.due_soon[0];
  if (bill) nudges.push(`${bill.merchant} of ${rupees(bill.amount)} is due on ${shortDate(bill.due)}. Keep that money aside.`);

  return nudges.slice(0, 3);
}
