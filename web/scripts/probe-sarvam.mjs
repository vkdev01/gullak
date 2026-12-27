/**
 * Exercises the Sarvam logic against the real demo store with a stubbed network,
 * so the tool loop and the handling of model output are checked without a key.
 *
 * Run with: npm run check:sarvam
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import Module from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The probe compiles the shared core next to the demo store; resolve @gullak/core/*
// to that build, because node cannot run the TypeScript sources.
const here = path.dirname(fileURLToPath(import.meta.url));
const coreDir = path.join(here, "..", ".probe", "packages", "core", "src");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (typeof request === "string" && request.startsWith("@gullak/core/")) {
    return resolve.call(this, path.join(coreDir, request.slice("@gullak/core/".length) + ".js"), ...rest);
  }
  return resolve.call(this, request, ...rest);
};


const require = createRequire(import.meta.url);
const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  },
};

const { demo } = require("../.probe/web/src/lib/api/demo.js");
const { createAgent } = require("../.probe/packages/core/src/sarvam/agent.js");
const { parseSpoken, suggestCategories } = require("../.probe/packages/core/src/sarvam/capture.js");
const { buildNudges } = require("../.probe/packages/core/src/sarvam/nudges.js");
const { translate } = require("../.probe/packages/core/src/sarvam/client.js");

const sent = [];
let replies = [];
globalThis.fetch = async (url, init) => {
  if (url.endsWith("/text-lid")) return { ok: true, status: 200, json: async () => ({ language_code: "en-IN", script_code: "Latn" }) };
  sent.push({ url, body: JSON.parse(init.body) });
  const next = replies.shift();
  return { ok: next.status === undefined, status: next.status ?? 200, json: async () => next };
};
const says = (content, tool_calls) => ({ choices: [{ message: { content, tool_calls } }] });
const calls = (name, args = {}) => [{ id: name, type: "function", function: { name, arguments: JSON.stringify(args) } }];

demo.seedDemo();
// the agent takes the app's own client, which is async
const ledger = new Proxy({}, { get: (_, name) => async (...args) => (name === "budgets" ? demo.budgets() : demo[name](...args)) });

replies = [
  says(null, calls("get_spending", { group_by: "merchant", period: "last_period" })),
  says("Swiggy."),
];
const agent = createAgent("k", ledger);
const answer = await agent.send("where did it go?");
assert.equal(answer.text, "Swiggy.");
assert.equal(answer.cards.length, 1);
const toolResult = JSON.parse(sent[1].body.messages.at(-1).content);
assert.ok(toolResult.total > 0 && toolResult.to < demo.dashboard().period_start);

// a change waits for confirmation
const rows = () => demo.transactions({ limit: 100000 }).length;
const count = rows();
const spend = { amount: 380, direction: "debit", merchant: "Swiggy", date: "2026-01-02" };
replies = [says(null, calls("add_entries", { entries: [spend] }))];
const proposed = await agent.send("swiggy 380");
assert.equal(proposed.actions.length, 1);
assert.equal(rows(), count);
replies = [says("Added.")];
const { outcomes, turn } = await agent.confirm();
assert.equal(rows(), count + 1);
assert.equal(turn.text, "Added.");
await outcomes[0].undo();
assert.equal(rows(), count);

// moving on without confirming changes nothing and keeps the history valid
replies = [says(null, calls("add_entries", { entries: [spend] }))];
await agent.send("swiggy 380");
replies = [says("Fine.")];
await agent.send("never mind");
assert.equal(rows(), count);
const wire = sent.at(-1).body.messages;
for (const m of wire) {
  for (const call of m.tool_calls ?? []) assert.ok(wire.some((r) => r.tool_call_id === call.id));
}

// refs the model made up are refused, real ones can be deleted
replies = [says(null, calls("delete_entries", { refs: ["e999"] })), says("Which one?")];
assert.equal((await agent.send("delete it")).actions.length, 0);
replies = [says(null, calls("search_entries", { query: "Rent" })), says(null, calls("delete_entries", { refs: ["e2"] }))];
const doomed = await agent.send("delete a rent entry");
assert.equal(doomed.actions[0].danger, true);
replies = [says("Gone.")];
await agent.confirm();
assert.equal(rows(), count - 1);

replies = [says(null, calls("set_budget", { category: "Dining", amount: 8000 }))];
await agent.send("dining budget 8000");
replies = [says("Set.")];
await agent.confirm();
assert.equal(demo.budgets()[0].amount, 800000);

replies = [says(null, calls("create_goal", { name: "Goa", target: -1 })), says("How much?")];
assert.equal((await agent.send("goa goal")).actions.length, 0);

// advice is computed in code, and the plan never exceeds the surplus
replies = [says(null, calls("get_health_check")), says("Here is your plan.")];
const review = await agent.send("review my money");
assert.equal(review.cards.length, 2);
const health = JSON.parse(sent.at(-1).body.messages.at(-1).content);
assert.ok(health.findings.length > 0);
assert.ok(health.suggested_plan.reduce((sum, s) => sum + s.rupees, 0) <= health.surplus + 1);
assert.ok(sent.at(-1).body.messages[0].content.includes("net_worth"));

const categories = demo.categories().filter((c) => c.parent_id);
const dining = categories.find((c) => c.name === "Dining").id;
replies = [
  says(
    JSON.stringify({
      transactions: [
        { amount: 380, direction: "debit", merchant: "Swiggy", words: "swiggy 380", date: "2026-01-02", category: "dining", confidence: 2 },
        { amount: 90, direction: "sideways", merchant: "Auto", date: "2999-01-01", category: "Nope", confidence: 0.4 },
        { amount: -5, direction: "debit", merchant: "Bad", date: "", category: "", confidence: 1 },
      ],
    }),
  ),
];
const entries = await parseSpoken("k", "swiggy 380 auto 90", "2026-01-03", categories);
assert.deepEqual(entries, [
  { amount: 38000, direction: "debit", merchant: "Swiggy", note: "swiggy 380", date: "2026-01-02", categoryId: dining, confidence: 1 },
  { amount: 9000, direction: "debit", merchant: "Auto", note: "", date: "2026-01-03", categoryId: null, confidence: 0.4 },
]);

replies = [says('{"transactions":[{"amount":2500,"direction":"credit","merchant":"","category":"Salary (income)"}]}')];
const [salary] = await parseSpoken("k", "2500 salary", "2026-01-03", categories);
assert.equal(salary.merchant, "Salary");
assert.equal(salary.categoryId, categories.find((c) => c.name === "Salary").id);

replies = [says("not json")];
await assert.rejects(parseSpoken("k", "x", "2026-01-03", categories), /could not be read/);

replies = [says('{"rows":[{"row":0,"category":"Dining","confidence":0.9},{"row":9,"category":"Dining","confidence":1}]}')];
assert.deepEqual(
  await suggestCategories("k", [{ id: "a", merchant: "Chai Point", note: "", direction: "debit" }], categories),
  { a: { categoryId: dining, confidence: 0.9 } },
);

const account = demo.accounts()[0].id;
const flagged = demo.createTransaction({ account_id: account, amount: 100, merchant: "Kirana", needs_review: true });
assert.ok(demo.review().some((r) => r.id === flagged.id));

assert.ok(buildNudges(demo.dashboard(), demo.group("merchant")).length > 0);

const before = sent.length;
assert.equal(await translate("k", "hello", "en-IN"), "hello");
assert.equal(sent.length, before);

replies = [{ status: 403 }];
await assert.rejects(translate("k", "hello", "hi-IN"), /rejected the API key/);

console.log("sarvam probe: ok");
