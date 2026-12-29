import type { api } from "../api";
import type { Txn } from "../api/types";
import { money, shortDate } from "../format";
import { ledgerHref } from "../links";
import { dateOf, findByName, fn, num, paiseOf, str, textOf, type Action, type Args, type Card } from "./helpers";

/** Everything the screens can change that is not day-to-day money in and out. */
export type ManageLedger = Pick<
  typeof api,
  | "accounts"
  | "addDefaultCategories"
  | "budgets"
  | "categories"
  | "createAccount"
  | "createBudget"
  | "createCategory"
  | "createGoal"
  | "createRule"
  | "deleteBudget"
  | "deleteGoal"
  | "deleteRule"
  | "goals"
  | "household"
  | "imports"
  | "removeAccount"
  | "rules"
  | "undoContribution"
  | "undoImport"
  | "updateAccount"
  | "updateHousehold"
  | "updateTransaction"
>;

export const ACCOUNT_TYPES = [
  "bank",
  "credit_card",
  "cash",
  "wallet",
  "fd",
  "rd",
  "ppf",
  "epf",
  "nps",
  "mutual_fund",
  "stocks",
  "gold",
  "other_investment",
];

const PAGES: Record<string, string> = {
  dashboard: "/",
  ledger: "/ledger/",
  review: "/review/",
  import: "/import/",
  budgets: "/budgets/",
  goals: "/goals/",
  income: "/income/",
  savings: "/savings/",
  accounts: "/accounts/",
};

export const manageTools = (categories: { leaves: string[]; groups: string[]; all: string[] }, accounts: string[]) => [
  fn(
    "edit_entry",
    "Change one entry's amount, date, merchant, note, tags or direction.",
    {
      ref: str,
      amount: { ...num, description: "rupees" },
      date: { ...str, description: "YYYY-MM-DD" },
      merchant: str,
      note: str,
      tags: { type: "array", items: str },
      direction: { type: "string", enum: ["debit", "credit"] },
    },
    ["ref"],
  ),
  fn(
    "add_account",
    "Add a bank account, card, cash, wallet, or an investment such as PPF, FD, RD, mutual fund, stocks or gold.",
    {
      name: str,
      type: { type: "string", enum: ACCOUNT_TYPES },
      balance: { ...num, description: "rupees in it today" },
      monthly_amount: { ...num, description: "planned instalment in rupees, investments only" },
    },
    ["name", "type"],
  ),
  fn(
    "update_account",
    "Rename an account, record an investment's market value, or set its instalment or interest rate.",
    {
      account: { type: "string", enum: accounts },
      new_name: str,
      current_value: { ...num, description: "market value today in rupees" },
      monthly_amount: num,
      interest_rate: { ...num, description: "percent a year" },
    },
    ["account"],
  ),
  fn("remove_account", "Remove an account. One with history is archived.", { account: { type: "string", enum: accounts } }, [
    "account",
  ]),
  fn(
    "add_category",
    "Create a category, optionally under a parent group.",
    { name: str, parent: { type: "string", enum: [...categories.groups, ""] } },
    ["name"],
  ),
  fn("add_default_categories", "Add Gullak's standard set of categories."),
  fn("delete_budget", "Remove a budget. Leave category empty for the overall budget.", {
    category: { type: "string", enum: [...categories.all, ""] },
  }),
  fn("delete_goal", "Delete a savings goal.", { goal: str }, ["goal"]),
  fn("undo_goal_contribution", "Take back the latest amount added to a goal.", { goal: str }, ["goal"]),
  fn("set_salary_day", "Set the day of the month on which budget periods start.", { day: { type: "integer" } }, ["day"]),
  fn(
    "add_rule",
    "Always file merchants containing some text under a category.",
    { pattern: str, category: { type: "string", enum: categories.leaves } },
    ["pattern", "category"],
  ),
  fn("delete_rule", "Delete a filing rule.", { pattern: str }, ["pattern"]),
  fn("undo_last_import", "Remove every entry from the most recent statement import."),
  fn(
    "open_page",
    "Give the user a button that opens one of the app's screens, optionally filtered on the ledger.",
    {
      page: { type: "string", enum: Object.keys(PAGES) },
      search: str,
      category: { type: "string", enum: [...categories.all, ""] },
    },
    ["page"],
  ),
];

export const MANAGE_WRITES = [
  "edit_entry",
  "add_account",
  "update_account",
  "remove_account",
  "add_category",
  "add_default_categories",
  "delete_budget",
  "delete_goal",
  "undo_goal_contribution",
  "set_salary_day",
  "add_rule",
  "delete_rule",
  "undo_last_import",
];

export async function openPage(ledger: ManageLedger, args: Args): Promise<{ data: unknown; card: Card }> {
  const page = PAGES[textOf(args.page)] ? textOf(args.page) : "dashboard";
  let href = PAGES[page];
  const category = findByName(await ledger.categories(), args.category);
  const q = textOf(args.search);
  if (page === "ledger" && (q || category)) href = ledgerHref({ q: q || undefined, category: category?.id, when: "all" });
  const detail = [category?.name, q].filter(Boolean).join(", ");
  return {
    data: { button_shown: page, note: "The screen is not open yet: a button under your reply opens it. Do not write a link or button text." },
    card: {
      title: detail ? `Ledger · ${detail}` : page[0].toUpperCase() + page.slice(1),
      rows: [],
      link: { href, label: `Open ${page} →` },
    },
  };
}

/** Resolves names to real rows now, so the card shows exactly what Confirm will do. */
export async function prepareManage(
  ledger: ManageLedger,
  id: string,
  name: string,
  args: Args,
  entry: (ref: unknown) => Txn,
): Promise<Action> {
  switch (name) {
    case "edit_entry": {
      const before = entry(args.ref);
      const patch: Parameters<ManageLedger["updateTransaction"]>[1] = {};
      const lines: string[] = [];
      if (Number(args.amount) > 0) {
        patch.amount = paiseOf(args.amount);
        lines.push(`Amount: ${money(before.amount)} → ${money(patch.amount)}`);
      }
      if (textOf(args.date)) {
        patch.occurred_at = dateOf(args.date);
        lines.push(`Date: ${shortDate(before.occurred_at)} → ${shortDate(patch.occurred_at)}`);
      }
      if (textOf(args.merchant)) {
        patch.merchant = textOf(args.merchant).slice(0, 160);
        lines.push(`Name: ${before.merchant} → ${patch.merchant}`);
      }
      if (textOf(args.note)) {
        patch.note = textOf(args.note).slice(0, 2000);
        lines.push(`Note: ${patch.note}`);
      }
      if (Array.isArray(args.tags) && args.tags.length) {
        patch.tags = args.tags.map(textOf).filter(Boolean).slice(0, 10);
        lines.push(`Tags: ${patch.tags.join(", ")}`);
      }
      if (args.direction === "credit" || args.direction === "debit") {
        patch.direction = args.direction;
        lines.push(`Direction: money ${args.direction === "credit" ? "in" : "out"}`);
      }
      if (!lines.length) throw new Error("say what to change");
      return {
        id,
        title: `Edit ${before.merchant} · ${money(before.amount)}`,
        lines,
        run: async () => {
          await ledger.updateTransaction(before.id, patch);
          return {
            lines: ["Updated the entry"],
            undo: async () => {
              await ledger.updateTransaction(before.id, {
                merchant: before.merchant,
                note: before.note,
                tags: before.tags ?? [],
                ...(patch.amount || patch.occurred_at || patch.direction
                  ? { amount: before.amount, occurred_at: before.occurred_at, direction: before.direction }
                  : {}),
              });
            },
          };
        },
      };
    }
    case "add_account": {
      const title = textOf(args.name).slice(0, 80);
      if (!title) throw new Error("the account needs a name");
      const type = ACCOUNT_TYPES.includes(textOf(args.type)) ? textOf(args.type) : "bank";
      const balance = Number(args.balance) > 0 ? paiseOf(args.balance) : 0;
      const monthly = Number(args.monthly_amount) > 0 ? paiseOf(args.monthly_amount) : null;
      return {
        id,
        title: "Add an account",
        lines: [
          `${title} (${type.replace("_", " ")})${balance ? `, ${money(balance)} in it` : ""}${monthly ? `, ${money(monthly)} a period` : ""}`,
        ],
        run: async () => {
          const account = await ledger.createAccount({ name: title, type, opening_balance: balance, monthly_amount: monthly });
          return {
            lines: [`Added ${title}`],
            undo: async () => {
              await ledger.removeAccount(account.id);
            },
          };
        },
      };
    }
    case "update_account": {
      const account = findByName(await ledger.accounts(), args.account);
      if (!account) throw new Error("no account by that name");
      const body: Parameters<ManageLedger["updateAccount"]>[1] = {};
      const lines: string[] = [];
      if (textOf(args.new_name)) {
        body.name = textOf(args.new_name).slice(0, 80);
        lines.push(`Name: ${account.name} → ${body.name}`);
      }
      if (Number(args.current_value) > 0) {
        body.current_value = paiseOf(args.current_value);
        lines.push(`Market value: ${money(body.current_value)}`);
      }
      if (Number(args.monthly_amount) > 0) {
        body.monthly_amount = paiseOf(args.monthly_amount);
        lines.push(`Instalment: ${money(body.monthly_amount)} a period`);
      }
      if (Number(args.interest_rate) > 0 && Number(args.interest_rate) <= 100) {
        body.interest_rate = Number(args.interest_rate);
        lines.push(`Interest: ${body.interest_rate}% a year`);
      }
      if (!lines.length) throw new Error("say what to change");
      return {
        id,
        title: `Update ${account.name}`,
        lines,
        run: async () => {
          await ledger.updateAccount(account.id, body);
          return { lines: [`Updated ${body.name ?? account.name}`] };
        },
      };
    }
    case "remove_account": {
      const account = findByName(await ledger.accounts(), args.account);
      if (!account) throw new Error("no account by that name");
      return {
        id,
        title: `Remove ${account.name}`,
        danger: true,
        lines: ["An account with entries is archived and its history kept. An empty one is deleted."],
        run: async () => {
          const { result } = await ledger.removeAccount(account.id);
          return { lines: [`${account.name} ${result}`] };
        },
      };
    }
    case "add_category": {
      const title = textOf(args.name).slice(0, 60);
      if (!title) throw new Error("the category needs a name");
      const groups = (await ledger.categories()).filter((c) => !c.parent_id);
      const parent = findByName(groups, args.parent);
      return {
        id,
        title: "Add a category",
        lines: [parent ? `${title}, under ${parent.name}` : title],
        run: async () => {
          await ledger.createCategory({ name: title, parent_id: parent?.id ?? null });
          return { lines: [`Added the category ${title}`] };
        },
      };
    }
    case "add_default_categories":
      return {
        id,
        title: "Add the standard categories",
        lines: ["Categories you already have are left as they are."],
        run: async () => {
          await ledger.addDefaultCategories();
          return { lines: ["Added the standard categories"] };
        },
      };
    case "delete_budget": {
      const categories = await ledger.categories();
      const wanted = textOf(args.category);
      const category = wanted && wanted.toLowerCase() !== "overall" ? findByName(categories, wanted) : undefined;
      const budget = (await ledger.budgets()).find(
        (b) => b.is_active && (b.category_id ?? null) === (category?.id ?? null),
      );
      if (!budget) throw new Error("there is no budget for that");
      const label = category?.name ?? "Overall";
      return {
        id,
        title: `Delete the ${label} budget`,
        danger: true,
        lines: [`${money(budget.amount)} a month`],
        run: async () => {
          await ledger.deleteBudget(budget.id);
          return {
            lines: [`Deleted the ${label} budget`],
            undo: async () => {
              await ledger.createBudget({
                category_id: budget.category_id,
                amount: budget.amount,
                rollover: budget.rollover,
                fixed: budget.fixed,
              });
            },
          };
        },
      };
    }
    case "delete_goal":
    case "undo_goal_contribution": {
      const goal = findByName(await ledger.goals(), args.goal);
      if (!goal) throw new Error("no goal by that name");
      const remove = name === "delete_goal";
      return {
        id,
        title: remove ? `Delete the goal ${goal.name}` : `Undo the last amount added to ${goal.name}`,
        danger: remove,
        lines: [`${money(goal.contributed)} of ${money(goal.target)} saved so far`],
        run: async () => {
          if (remove) await ledger.deleteGoal(goal.id);
          else await ledger.undoContribution(goal.id);
          return { lines: [remove ? `Deleted ${goal.name}` : `Removed the latest amount from ${goal.name}`] };
        },
      };
    }
    case "set_salary_day": {
      const day = Math.floor(Number(args.day));
      if (!(day >= 1 && day <= 28)) throw new Error("pick a day from 1 to 28");
      const previous = (await ledger.household()).cycle_start_day;
      return {
        id,
        title: "Change when your month starts",
        lines: [`Day ${previous} → day ${day} of each month`],
        run: async () => {
          await ledger.updateHousehold({ cycle_start_day: day });
          return {
            lines: [`Periods now start on day ${day}`],
            undo: async () => {
              await ledger.updateHousehold({ cycle_start_day: previous });
            },
          };
        },
      };
    }
    case "add_rule": {
      const pattern = textOf(args.pattern).slice(0, 80);
      const category = findByName((await ledger.categories()).filter((c) => c.parent_id), args.category);
      if (!pattern || !category) throw new Error("need the text to match and an existing category");
      return {
        id,
        title: "Add a filing rule",
        lines: [`Anything containing "${pattern}" goes to ${category.name}`],
        run: async () => {
          const rule = await ledger.createRule({ pattern, category_id: category.id });
          return {
            lines: [`Rule added for "${pattern}"`],
            undo: async () => {
              await ledger.deleteRule(rule.id);
            },
          };
        },
      };
    }
    case "delete_rule": {
      const wanted = textOf(args.pattern).toLowerCase();
      const rule = (await ledger.rules()).find((r) => wanted && r.pattern.toLowerCase().includes(wanted));
      if (!rule) throw new Error("no rule for that text");
      return {
        id,
        title: "Delete a filing rule",
        danger: true,
        lines: [`"${rule.pattern}" → ${rule.category_name ?? "a category"}`],
        run: async () => {
          await ledger.deleteRule(rule.id);
          return { lines: [`Deleted the rule for "${rule.pattern}"`] };
        },
      };
    }
    case "undo_last_import": {
      const batch = (await ledger.imports())
        .filter((b) => b.status === "committed" && b.imported_count > 0)
        .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))[0];
      if (!batch) throw new Error("there is no import to undo");
      return {
        id,
        title: `Undo the import of ${batch.filename}`,
        danger: true,
        lines: [`${batch.imported_count} entries will be removed`],
        run: async () => {
          const { deleted } = await ledger.undoImport(batch.id);
          return { lines: [`Removed ${deleted} imported entries`] };
        },
      };
    }
    default:
      throw new Error("unknown function");
  }
}
