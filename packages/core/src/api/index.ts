import { getToken, request, setToken } from "./client";
import { configureApiClient, hasApi } from "./client";
import type {
  Account,
  AccountInput,
  Budget,
  BudgetStatus,
  BudgetSuggestion,
  Category,
  Count,
  Dashboard,
  Goal,
  GroupRow,
  Household,
  MoneySummary,
  Removed,
  Series,
  ImportBatch,
  ImportDecision,
  ImportPreview,
  ReviewRow,
  Rule,
  Summary,
  TransactionDetail,
  TransactionPatch,
  Txn,
} from "./types";

export type {
  Account,
  AccountInput,
  Budget,
  BudgetStatus,
  BudgetSuggestion,
  Category,
  Count,
  Dashboard,
  Goal,
  GroupRow,
  Household,
  MoneySummary,
  PeriodFlow,
  Removed,
  ImportBatch,
  ImportDecision,
  ImportPreview,
  ImportRow,
  Insight,
  ReviewRow,
  Rule,
  Series,
  Summary,
  TransactionDetail,
  TransactionPatch,
  Txn,
} from "./types";
export { configureApiClient, getToken, hasApi, setToken };

/**
 * One interface, two transports: the FastAPI service when an API URL is set,
 * otherwise the demo store the web app registers (browser-only, localStorage).
 * Mobile never registers one, so it always talks to the service.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DemoStore = Record<string, (...args: any[]) => any>;

let demoStore: DemoStore | null = null;

export function setDemoStore(store: DemoStore) {
  demoStore = store;
}

export const isDemoMode = () => demoStore !== null;

export const api = {
  signup: (email: string, password: string, name: string): Promise<{ access_token: string }> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.signup(email, password, name))
      : request("/auth/signup", { method: "POST", body: JSON.stringify({ email, password, name }) }),

  login: (email: string, password: string): Promise<{ access_token: string }> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.login(email, password))
      : request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),

  me: (): Promise<{ id: string; name: string; email: string; household_id: string }> =>
    isDemoMode() ? Promise.resolve(demoStore!.me()) : request("/me"),

  accounts: (): Promise<Account[]> => (isDemoMode() ? Promise.resolve(demoStore!.accounts()) : request("/accounts")),

  createAccount: (body: AccountInput): Promise<Account> =>
    isDemoMode() ? Promise.resolve(demoStore!.createAccount(body)) : request("/accounts", { method: "POST", body: JSON.stringify(body) }),

  updateAccount: (id: string, body: AccountInput): Promise<Account> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.updateAccount(id, body))
      : request(`/accounts/${id}`, { method: "PATCH", body: JSON.stringify(body) }),

  transfer: (body: { from_account_id: string; to_account_id: string; amount: number; occurred_at: string; note?: string }) =>
    isDemoMode() ? Promise.resolve(demoStore!.transfer(body)) : request("/transfers", { method: "POST", body: JSON.stringify(body) }),

  moneySummary: (periods = 6): Promise<MoneySummary> =>
    isDemoMode() ? Promise.resolve(demoStore!.moneySummary(periods)) : request(`/money/summary?periods=${periods}`),

  addDefaultCategories: (): Promise<Category[]> =>
    isDemoMode() ? Promise.resolve(demoStore!.addDefaultCategories()) : request("/categories/defaults", { method: "POST" }),

  categories: (): Promise<Category[]> => (isDemoMode() ? Promise.resolve(demoStore!.categories()) : request("/categories")),

  createCategory: (body: { name: string; parent_id?: string | null }): Promise<Category> =>
    isDemoMode() ? Promise.resolve(demoStore!.createCategory(body)) : request("/categories", { method: "POST", body: JSON.stringify(body) }),

  household: (): Promise<Household> => (isDemoMode() ? Promise.resolve(demoStore!.household()) : request("/household")),

  updateHousehold: (body: Partial<Pick<Household, "name" | "cycle_start_day">>): Promise<Household> =>
    isDemoMode() ? Promise.resolve(demoStore!.updateHousehold(body)) : request("/household", { method: "PATCH", body: JSON.stringify(body) }),

  transactions: (params: Record<string, string | number | boolean> = {}): Promise<Txn[]> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.transactions(params))
      : request(
          `/transactions?${new URLSearchParams(
            Object.entries(params).map(([k, v]) => [k, String(v)]),
          ).toString()}`,
        ),

  transaction: (id: string): Promise<TransactionDetail> =>
    isDemoMode() ? Promise.resolve(demoStore!.transaction(id) as TransactionDetail) : request(`/transactions/${id}`),

  count: (params: Record<string, string | number | boolean> = {}): Promise<Count> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.count(params))
      : request(
          `/transactions/count?${new URLSearchParams(
            Object.entries(params).map(([k, v]) => [k, String(v)]),
          ).toString()}`,
        ),

  createTransaction: (body: Record<string, unknown>): Promise<Txn> =>
    isDemoMode() ? Promise.resolve(demoStore!.createTransaction(body)) : request("/transactions", { method: "POST", body: JSON.stringify(body) }),

  recategorise: (id: string, category_id: string): Promise<Txn> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.recategorise(id, category_id))
      : request(`/transactions/${id}?category_id=${category_id}`, { method: "PATCH" }),

  updateTransaction: (id: string, body: TransactionPatch): Promise<Txn> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.updateTransaction(id, body))
      : request(`/transactions/${id}`, { method: "PATCH", body: JSON.stringify(body) }),

  deleteTransaction: (id: string): Promise<{ deleted: number }> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.deleteTransactions([id]))
      : request(`/transactions/${id}`, { method: "DELETE" }),

  deleteTransactions: (ids: string[]): Promise<{ deleted: number }> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.deleteTransactions(ids))
      : request("/transactions/bulk-delete", { method: "POST", body: JSON.stringify({ ids }) }),

  removeAccount: (id: string): Promise<Removed> =>
    isDemoMode() ? Promise.resolve(demoStore!.removeAccount(id)) : request(`/accounts/${id}`, { method: "DELETE" }),

  undoImport: (batchId: string): Promise<{ deleted: number }> =>
    isDemoMode() ? Promise.resolve(demoStore!.undoImport(batchId)) : request(`/imports/${batchId}`, { method: "DELETE" }),

  deleteGoal: (id: string): Promise<void> =>
    isDemoMode() ? Promise.resolve(demoStore!.deleteGoal(id)) : request(`/goals/${id}`, { method: "DELETE" }),

  undoContribution: (goalId: string): Promise<Goal> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.undoContribution(goalId) as Goal)
      : request(`/goals/${goalId}/contributions/latest`, { method: "DELETE" }),

  summary: (): Promise<Summary> => (isDemoMode() ? Promise.resolve(demoStore!.summary()) : request("/transactions/summary")),

  seedDemo: (): Promise<{ created: number }> =>
    isDemoMode() ? Promise.resolve(demoStore!.seedDemo()) : request("/demo/seed", { method: "POST" }),

  resetDemo: (): Promise<void> => {
    demoStore?.reset();
    return Promise.resolve();
  },

  // ---- imports -------------------------------------------------------------
  previewImport: (body: { account_id: string; filename?: string; csv: string; mapping?: Record<string, string> }): Promise<ImportPreview> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.previewImport(body))
      : request("/imports/preview", { method: "POST", body: JSON.stringify(body) }),

  commitImport: (batchId: string, decisions?: ImportDecision[]): Promise<ImportBatch> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.commitImport(batchId, decisions))
      : request(`/imports/${batchId}/commit`, { method: "POST", body: JSON.stringify({ decisions: decisions ?? [] }) }),

  imports: (): Promise<ImportBatch[]> => (isDemoMode() ? Promise.resolve(demoStore!.imports()) : request("/imports")),

  // ---- rules ---------------------------------------------------------------
  rules: (): Promise<Rule[]> => (isDemoMode() ? Promise.resolve(demoStore!.rules()) : request("/rules")),

  createRule: (body: { pattern: string; category_id: string; name?: string; match_type?: Rule["match_type"] }): Promise<Rule> =>
    isDemoMode() ? Promise.resolve(demoStore!.createRule(body)) : request("/rules", { method: "POST", body: JSON.stringify(body) }),

  deleteRule: (id: string): Promise<void> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.deleteRule(id))
      : request(`/rules/${id}`, { method: "DELETE" }),

  // ---- review --------------------------------------------------------------
  review: (): Promise<ReviewRow[]> => (isDemoMode() ? Promise.resolve(demoStore!.review()) : request("/transactions/review")),

  bulkCategorise: (ids: string[], category_id: string): Promise<{ updated: number }> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.bulkCategorise(ids, category_id))
      : request("/transactions/bulk", { method: "POST", body: JSON.stringify({ ids, category_id }) }),

  // ---- planning ------------------------------------------------------------
  dashboard: (): Promise<Dashboard> => (isDemoMode() ? Promise.resolve(demoStore!.dashboard()) : request("/dashboard")),

  budgets: (): Promise<Budget[]> => (isDemoMode() ? Promise.resolve(demoStore!.budgets()) : request("/budgets")),

  createBudget: (body: { category_id?: string | null; amount: number; rollover?: boolean; fixed?: boolean; name?: string }): Promise<Budget> =>
    isDemoMode() ? Promise.resolve(demoStore!.createBudget(body)) : request("/budgets", { method: "POST", body: JSON.stringify(body) }),

  budgetStatus: (): Promise<BudgetStatus[]> =>
    isDemoMode() ? Promise.resolve(demoStore!.budgetStatus()) : request("/budgets/status"),

  updateBudget: (id: string, body: { amount?: number; rollover?: boolean; fixed?: boolean; name?: string }): Promise<Budget> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.updateBudget(id, body))
      : request(`/budgets/${id}`, { method: "PATCH", body: JSON.stringify(body) }),

  deleteBudget: (id: string): Promise<void> =>
    isDemoMode() ? Promise.resolve(demoStore!.deleteBudget(id)) : request(`/budgets/${id}`, { method: "DELETE" }),

  budgetSuggestions: (): Promise<BudgetSuggestion[]> =>
    isDemoMode() ? Promise.resolve(demoStore!.budgetSuggestions()) : request("/budgets/suggestions"),

  goals: (): Promise<Goal[]> => (isDemoMode() ? Promise.resolve(demoStore!.goals()) : request("/goals")),

  createGoal: (body: { name: string; target: number; monthly_target?: number | null }): Promise<Goal> =>
    isDemoMode() ? Promise.resolve(demoStore!.createGoal(body) as Goal) : request("/goals", { method: "POST", body: JSON.stringify(body) }),

  contribute: (goalId: string, amount: number): Promise<Goal> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.contribute(goalId, amount) as Goal)
      : request(`/goals/${goalId}/contributions`, { method: "POST", body: JSON.stringify({ amount }) }),

  recurring: (): Promise<Series[]> => (isDemoMode() ? Promise.resolve(demoStore!.recurring()) : request("/recurring")),

  group: (
    by: "category" | "day" | "merchant",
    start?: string,
    end?: string,
    flow: "spend" | "income" | "invest" | "withdraw" = "spend",
  ): Promise<GroupRow[]> =>
    isDemoMode()
      ? Promise.resolve(demoStore!.group(by, start, end, flow))
      : request(`/transactions/group?by=${by}&flow=${flow}${start ? `&start=${start}` : ""}${end ? `&end=${end}` : ""}`),
};


/** Wipe the browser store and start again. Only meaningful in demo mode. */
export async function resetDemoData(): Promise<void> {
  demoStore?.reset();
}
