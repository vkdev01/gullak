# Gullak

An AI-agentic savings platform. This repository carries **MVP 0, MVP 1 and MVP 2**: the ledger
skeleton, the statement import that makes it trustworthy, and the planning layer that says whether
you are on track.

**Live demo:** https://vkdev01.github.io/gullak/ — the Next.js app exported as static files and
running entirely in your browser (no server, no signup).

## Sarvam Year-End Hackathon (Save More Money)

**Built before the hackathon (November 2026):** the ledger, CSV statement import, budgets, goals and
the web app and API described below. It did not use any AI model.

**Built during the hackathon, with Sarvam:**

**Assistant mode** is the default view: one conversation that runs the whole ledger. Switch to the
**Dashboard** at the top whenever you want to do things by hand; Gullak remembers your choice.

| Feature | What happens | Sarvam | Code |
| --- | --- | --- | --- |
| **Agent** | Ask or change anything the screens can (entries, accounts, categories, budgets, goals, rules, salary day, import undo), in any language, typed or spoken. Reads run at once and are drawn as tables from the ledger. Every change waits for **Confirm**, and additions and imports can be undone. | Sarvam 105B (function calling), Saaras v4, Bulbul v3, Language ID | [agent.ts](web/src/lib/sarvam/agent.ts) |
| **Money coach** | “What is wrong and what should I do?” returns a health check and a monthly plan, including emergency fund and investing. Findings and amounts are computed in code; the model explains them and can act on them. | Sarvam 105B | [advice.ts](web/src/lib/sarvam/advice.ts) |
| **Statement import in chat** | Attach a CSV, see what will be added and skipped, then confirm. No model involved. | — | [useAgent.ts](web/src/hooks/useAgent.ts) |
| **Paste bank SMS** | Paste bank or UPI messages into the chat; each becomes an entry waiting for confirmation. | Sarvam 105B | [agent.ts](web/src/lib/sarvam/agent.ts) |
| **Can I afford it?** | “Can I afford a 30000 rupee phone?” is answered from your balance, spending and goals. The verdict is computed in code. | Sarvam 105B | [advice.ts](web/src/lib/sarvam/advice.ts) |
| **Voice chat** | A hands-free loop: speak, hear the answer, speak again. A change is never confirmed by voice, only by tapping. | Saaras v4, Bulbul v3 | [useVoiceMode.ts](web/src/hooks/useVoiceMode.ts) |
| **Say it to add it** | On the Ledger, “Aaj Swiggy pe 380 aur auto ko 90” becomes separate entries waiting in Review. | Saaras v4 (code-mix), Sarvam 105B (structured output) | [capture.ts](web/src/lib/sarvam/capture.ts) |
| **Categorise unknown merchants** | Your rules and the merchant list go first. For the rest Sarvam suggests a category with its confidence, and you confirm. | Sarvam 105B | [capture.ts](web/src/lib/sarvam/capture.ts) |
| **Nudges in 11 languages** | Short savings nudges built from your own numbers, translated and read aloud. | Mayura v1, Bulbul v3 | [nudges.ts](web/src/lib/sarvam/nudges.ts) |

The agent only proposes. Nothing it adds, changes or deletes happens until you confirm it. Pick the chat
model next to the message box (on phones, in **Settings**): **Fast** (Sarvam 105B Conversations) or **Deep**
(Sarvam 105B with reasoning). The advice is general guidance, not regulated financial advice.

The conversation is saved in your browser and survives a reload. In the demo, **Settings** can also download a
backup of your data, restore it or reset it.

**[Watch the demo video](https://vkdev01.github.io/gullak/demo/)** (5 minutes: the assistant with voice, then a short tour)

### Try it

1. Open the [live demo](https://vkdev01.github.io/gullak/) and click **Load demo data**.
2. Open **Settings** and paste your [Sarvam API key](https://indus.sarvam.ai/key-management).
3. Try `Where did my money go this month?`, then `Aaj Swiggy pe 380 aur auto ko 90` and confirm.
4. Try `Food ke liye 8000 ka budget banao`, `Start a Goa trip goal of 50000`, or speak.
5. Switch to **Dashboard** and change the nudges to your language.

The key stays in your browser and there is no Gullak server in the demo. What you say or type, the figures
and entries the agent looks up, the merchant rows you ask it to categorise and the nudge text go to
`api.sarvam.ai`.

## Layout

```
gullak/
├── web/                    the Next.js app — everything front end lives here
│   ├── src/
│   │   ├── app/            routes only (App Router)
│   │   ├── components/     layout/ · ui/ · dashboard/ · ledger/ · import/ · review/ · accounts/
│   │   ├── hooks/          data and UI state, one hook per concern
│   │   ├── lib/            api/ (client, demo, types) · format · parse · csv · merchants · plan · recurring
│   │   ├── styles/         tokens, mixins, globals
│   │   └── config/         site metadata, navigation
│   ├── next.config.mjs     static export + basePath
│   └── package.json
├── api/                    the FastAPI service
│   ├── app/                main, models, schemas, security, routers/, services/, seed
│   ├── migrations/         001_init … 006, including row-level security
│   └── tests/              smoke, import, budgets, money-flow and removal suites
├── prototype/              single-file HTML prototype of the same screens
├── docker-compose.yml      postgres + api + web
└── .github/workflows/      pages.yml (deploy) · ci.yml (build + tests)
```

Two rules keep this maintainable: **routes compose, they do not implement** — anything with logic
lives in `components/`, `hooks/` or `lib/`; and **the API is the only thing that touches data** —
the web app renders what it is given.

## Run it

**Static, no backend** (what GitHub Pages serves):

```bash
cd web && npm install && npm run build   # emits web/out
```

With `NEXT_PUBLIC_API_URL` unset, `lib/api` swaps its HTTP transport for `lib/api/demo.ts`, a
localStorage implementation of the same contract, so the exported site works on its own.

**Full stack, one command each:**

```bash
make setup     # venv (python3.12), API deps, web deps, .env files
make dev       # API on :8000 + web on :3000, SQLite at api/gullak.db
make help      # every target
```

Other ways in:

```bash
make web WEB_API=        # web only, on the in-browser demo store
docker compose up        # db :5432 · api :8000 · web :3000 (same as make up)
```

Or run the halves by hand:

```bash
cd api && pip install -r requirements.txt && uvicorn app.main:app --reload
cd web && NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

## Tests

```bash
make test      # API tests + web typecheck + demo-store probe
make check     # the same, then the production build: exactly what CI runs
```

Or individually: `make test-api`, `make test-web`, `make typecheck`, `make build`.

With the API running on port 8000, `cd web && npm run check:api` drives every assistant action against it
(it writes test data, so use a throwaway database).

CI runs both on every push and pull request.

## What each milestone proves

**MVP 0 — the ledger you can enter.** Accounts, categories, transactions, quick add.
Exit test: *you can enter a real month in under ten minutes, and a second account can never see the
first household's rows.*

**MVP 1 — the ledger you can trust.** Statement import in two phases, a seed list of Indian
merchants, user rules that beat the heuristics, and a review queue for whatever is left.
Exit test: *re-importing the same statement imports zero rows, at least 90% of rows are
auto-categorised, and the rest can be fixed in bulk.*

**MVP 2 — the plan.** Budgets on salary-anchored periods with pace and rollover, goals with a
projected finish, recurring detection, transfers as paired legs, and a dashboard whose every
number is arithmetic over rows.
Exit test: *budget status matches a hand-built spreadsheet to the paisa, and every dashboard
number opens to the transactions behind it.*

Tenant isolation is enforced three times over: the API derives the household from the caller's
membership rather than from the request, every query filters on it, and the migrations enable
row-level security so the database refuses cross-tenant reads even if application code forgets.
Duplicate imports are guarded the same way — the preview flags them, the commit skips them, and a
unique partial index on `(account_id, dedupe_hash)` is the last line of defence.

## When something breaks

Most failures are one of four things. The app tells you which by where it breaks:

| Symptom | Cause | Fix |
| --- | --- | --- |
| Every page says "Could not reach the API" | `NEXT_PUBLIC_API_URL` is set but nothing is listening | start `uvicorn app.main:app` in `api/`, or unset the variable to run on the demo store |
| The browser console shows a CORS error | the web app is on a different origin than `WEB_ORIGIN` | set `WEB_ORIGIN=http://localhost:3001` (comma-separated for several) |
| The dashboard or budgets page fails only in your browser | your demo store was written by an older build | **Reset demo data** on the dashboard, or clear `gullak.static.*` from localStorage |
| A 401 on every call | the token expired or was cleared | sign in again at `/login` |

The static demo keeps its data in `localStorage`, which means your browser carries a schema
written by whichever version you first loaded. `web/scripts/probe-demo-store.mjs` exercises the
store against a fresh, an older and a corrupt payload, and CI runs it before every build.

## Working on this repo

Branch per feature, merge to `main` when the work is done and CI is green:

```bash
git checkout -b feature/statement-import
# …commits…
git push -u origin feature/statement-import
gh pr create --fill          # then merge, or merge locally with --no-ff
```

Commit messages follow `type(scope): summary` — `feat(ledger): …`, `fix(api): …`,
`refactor(web): …`, `docs: …`. One logical change per commit; the body explains why, not what.

## Deploying

Push to `main` → `pages.yml` builds `web/` as a static export with the base path injected by
`actions/configure-pages` and publishes it to Pages. To host elsewhere, run `npm run build` in
`web/` and serve `web/out/`; set `NEXT_PUBLIC_API_URL` at build time to point the app at a live API.

**Full stack on Render:** [render.yaml](render.yaml) describes the database, the API and the web app. In
Render choose **New → Blueprint** and pick this repository. On the free plan the API sleeps when idle and
the database expires after 30 days.

## Deliberately not yet

PDF statements, automatic SMS reading, splits, attachments and proactive notifications. Those arrive in MVP 3
through MVP 5; the roadmap lives in the planning documents.
