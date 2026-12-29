/**
 * Drives every assistant action through the real app client against a running
 * FastAPI service, with the model's choices scripted. Proves the agent can do
 * what the screens do. Run with: npm run check:api (needs the API on :8000).
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";

process.env.NEXT_PUBLIC_API_URL ??= "http://127.0.0.1:8000";

const require = createRequire(import.meta.url);
const store = new Map();
const localStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
};
globalThis.window = { localStorage, location: { pathname: "/", assign: () => {} } };
globalThis.localStorage = localStorage;

const lib = process.env.NEXT_PUBLIC_API_URL === "demo" ? "demo" : "api";
if (lib === "demo") delete process.env.NEXT_PUBLIC_API_URL;

const { api, setToken } = require("../.probe/api/index.js");
const { createAgent } = require("../.probe/sarvam/agent.js");

let next = null;
let n = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (!String(url).startsWith("https://api.sarvam.ai")) return realFetch(url, init);
  const json = (body) => ({ ok: true, status: 200, json: async () => body });
  if (String(url).endsWith("/text-lid")) return json({ language_code: "en-IN", script_code: "Latn" });
  const call = next;
  next = null;
  const message = call
    ? { content: null, tool_calls: [{ id: `c${n++}`, type: "function", function: call }] }
    : { content: "ok" };
  return json({ choices: [{ message }] });
};

if (lib === "api") {
  const { access_token } = await api.signup(`probe${Date.now()}@example.com`, "password123", "Probe User");
  setToken(access_token);
}
if ((await api.categories()).length === 0) await api.addDefaultCategories();

const agent = createAgent("k", api);

/** One scripted tool call; returns the turn plus what the model was told back. */
async function call(name, args = {}) {
  next = { name, arguments: JSON.stringify(args) };
  const turn = await agent.send(`${name} please`);
  const { history } = agent.state();
  const reply = history.filter((m) => m.role === "tool").at(-1);
  return { turn, result: turn.actions.length ? null : JSON.parse(reply?.content ?? "null") };
}

/** A change: proposed, then confirmed, and it must not report a failure. */
async function change(name, args) {
  const { turn, result } = await call(name, args);
  assert.equal(turn.actions.length, 1, `${name} was not proposed: ${JSON.stringify(result)}`);
  const { outcomes } = await agent.confirm();
  assert.ok(!outcomes[0].lines[0].startsWith("Could not"), `${name}: ${outcomes[0].lines[0]}`);
  done.push(name);
  return outcomes[0];
}

const done = [];
const today = new Date().toLocaleDateString("en-CA");

await change("add_account", { name: "Probe Bank", type: "bank", balance: 50000 });
await change("add_account", { name: "Probe PPF", type: "ppf" });
await change("set_salary_day", { day: 1 });
await change("add_category", { name: "Chai", parent: "Food & drink" });
await change("add_rule", { pattern: "chaayos", category: "Chai" });
await change("add_entries", {
  entries: [
    { amount: 90000, direction: "credit", merchant: "Salary", date: today },
    { amount: 250, direction: "debit", merchant: "Chaayos", date: today },
  ],
});
assert.equal((await api.transactions({ q: "Chaayos" }))[0].category_name, "Chai");

const found = (await call("search_entries", { query: "Chaayos" })).result;
const ref = found.entries[0].ref;
await change("edit_entry", { ref, amount: 300, note: "with friends" });
assert.equal((await api.transactions({ q: "Chaayos" }))[0].amount, 30000);
await change("change_category", { refs: [ref], category: "Coffee" });
await change("delete_entries", { refs: [ref] });
assert.equal((await api.transactions({ q: "Chaayos" })).length, 0);

await change("set_budget", { category: "Food & drink", amount: 9000 });
await change("set_budget", { category: "Food & drink", amount: 10000 });
assert.equal((await api.budgets()).filter((b) => b.is_active)[0].amount, 1000000);
await change("delete_budget", { category: "Food & drink" });

await change("create_goal", { name: "Goa", target: 50000 });
await change("add_to_goal", { goal: "Goa", amount: 5000 });
await change("undo_goal_contribution", { goal: "Goa" });
assert.equal((await api.goals())[0].contributed, 0);
await change("delete_goal", { goal: "Goa" });

await change("move_money", { from_account: "Probe Bank", to_account: "Probe PPF", amount: 5000 });
await change("update_account", { account: "Probe PPF", current_value: 5200, monthly_amount: 5000 });
await change("remove_account", { account: "Probe PPF" });
await change("delete_rule", { pattern: "chaayos" });
await change("add_default_categories", {});

const csv = "Date,Narration,Withdrawal Amt.,Deposit Amt.\n01/12/2026,UPI/PROBE SHOP,120,\n";
const account = (await api.accounts()).find((a) => a.name === "Probe Bank");
const { batch } = await api.previewImport({ account_id: account.id, filename: "probe.csv", csv });
await api.commitImport(batch.id);
await change("undo_last_import", {});
assert.equal((await api.transactions({ q: "PROBE SHOP" })).length, 0);

await change("add_entries", { entries: [{ amount: 120, direction: "debit", merchant: "Auto", date: today }] });

const reads = [
  ["get_overview"],
  ["get_spending", { group_by: "category", period: "this_period" }],
  ["get_goals_and_bills"],
  ["get_budgets"],
  ["get_accounts"],
  ["get_health_check"],
  ["get_history"],
  ["can_i_afford", { price: 1000, item: "shoes" }],
  ["open_page", { page: "ledger", search: "Salary" }],
];
for (const [name, args] of reads) {
  const { result, turn } = await call(name, args);
  assert.ok(result && !result.error, `${name}: ${result?.error}`);
  assert.ok(turn.cards.length > 0 || name === "get_budgets" || name === "get_goals_and_bills", `${name}: no card`);
  done.push(name);
}

// a reload keeps the conversation and leaves no tool call unanswered
next = { name: "create_goal", arguments: '{"name":"Later","target":100}' };
await agent.send("a goal for later");
const restored = createAgent("k", api, () => "", JSON.parse(JSON.stringify(agent.state())));
const history = restored.state().history;
for (const m of history) {
  for (const c of m.tool_calls ?? []) assert.ok(history.some((r) => r.tool_call_id === c.id), "orphaned tool call");
}

console.log(`assistant parity (${lib}): ${new Set(done).size} actions ok`);
