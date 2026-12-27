# React Native app — port plan

**Status:** Phases 0–4 are built on `feat/react-native-app` and typecheck. Phase 5 (device QA,
EAS builds) is the only phase open — see `docs/plans/react-native-qa.md` for the 15-minute script.
**Branch:** `feat/react-native-app`, awaiting review before it merges to `main`.
**Ends up on main:** main carries the web app, the mobile app and one shared core. The web app
stays the hackathon submission and its behaviour does not change.

| Phase | State |
| --- | --- |
| 0 · shared core + Expo scaffold | done — `7801143` |
| 1 · assistant screen | done — merged (`0665037`) |
| 2 · ledger, dashboard and the other screens | done — merged (`db37da1`) |
| 3 · voice in and out | done — `expo-audio` mic, Bulbul playback |
| 4 · import and review | done — merged (`82ffb44`) |
| 5 · device QA, builds | open — script written, no device run yet |

## Goal

A React Native (Expo) client for Gullak on Android and iOS that shares all data and agent logic
with the web app. Same screens, same numbers, same Sarvam calls — a native shell around the
existing core.

## Scope

Screens: Assistant (default), Dashboard, Ledger, Review, Budgets, Goals, Income, Savings,
Accounts, Import, Settings, Login.

Not in scope: the localStorage demo store on mobile, the command palette and keyboard shortcuts,
PDF statements and SMS parsing (MVP 3), offline sync.

## Final layout on main

```
gullak/
├── package.json              npm workspaces root: ["packages/*", "web", "mobile"]
├── package-lock.json         one lockfile for the workspace
├── packages/core/            @gullak/core — everything shared, in one place
│   └── src/
│       ├── api/              types.ts, client.ts (transport), storage.ts (adapter interface)
│       ├── sarvam/           agent, capture, advice, nudges, client
│       ├── hooks/            the 14 hooks (react as a peer dependency)
│       └── plan.ts budgets.ts recurring.ts flows.ts csv.ts parse.ts format.ts merchants.ts tags.ts links.ts
├── web/                      Next.js app — screens, SCSS, demo store, next.config
├── mobile/                   Expo app — screens, theme.ts, AsyncStorage adapter
└── api/                      FastAPI — unchanged
```

| Piece | Before | After |
| --- | --- | --- |
| `api/` FastAPI service | — | unchanged |
| `lib/sarvam`, `plan`, `budgets`, `recurring`, `csv`, `format`, `merchants`, `flows`, `tags`, `links`, `api/types.ts` | `web/src/lib` | `packages/core/src` — one copy, both apps import it |
| 13 of 14 hooks | `web/src/hooks` | `packages/core/src/hooks`; `useHotkeys` stays in web |
| `useSarvamKey`, `useChatModel`, `useAgent` | `localStorage`, `window` events | core hooks over a storage adapter |
| `lib/api/client.ts` | hard-coded `localStorage` + redirect | core transport with an injected storage adapter |
| 49 components + 28 SCSS modules | `web/src/components` | rewritten as RN views + StyleSheet in `mobile/src` |
| `MicButton`, `SpeakButton` | `MediaRecorder` / `Audio` | `expo-audio` in mobile; web versions stay |
| `lib/api/demo.ts` | `web/src/lib` | stays in web only; mobile always talks to FastAPI |

## How the workspace is wired

- Root `package.json` with `workspaces: ["packages/*", "web", "mobile"]`; `web/package-lock.json`
  is replaced by one root lockfile.
- `@gullak/core` is consumed as TypeScript source: its `exports` point at `src/`, and Next uses
  `transpilePackages: ["@gullak/core"]`; there is no separate build step for the core.
- Imports change once, by codemod over `web/src`: `@/lib/plan` → `@gullak/core/plan`. The web
  app's own `@/` alias keeps pointing at `web/src` for its components.
- Storage is one `StorageAdapter` interface (`getItem`, `setItem`, `removeItem`, `subscribe`):
  web registers a `localStorage` adapter, mobile registers AsyncStorage. Nothing in the core
  touches `window`.
- The API client becomes a factory: web passes its http-or-demo choice, mobile always http.
- Metro must resolve the workspace symlink: set `watchFolders` and `nodeModulesPaths` in
  `mobile/metro.config.js`.

## Build and CI after the merge

- CI: root `npm ci`; jobs for core (typecheck + tests), web (typecheck, demo probe, Sarvam probe,
  build), mobile (typecheck, `expo export` smoke) and api (pytest).
- Pages workflow: install at the root, build `web`; the published output is identical.
- Makefile: `make setup` installs at the root; add `make core`, `make mobile`, `make test-core`;
  existing targets keep working.

## Landing it without breaking main

Phase 0 is the only risky merge: it moves code with no behaviour change. It lands alone and main
is proven by `make check` and a Pages deploy before any mobile work merges. Each later phase lands
on its own PR; main keeps shipping the web app throughout, and the mobile app is never part of the
Pages export.

## Phases

Estimates are supervised-agent days for one developer (7 in total; 31 manual).

| Phase | Issue | Work | Days | Done when |
| --- | --- | --- | --- | --- |
| 0 | #1 | npm workspace root, move shared code to `packages/core`, storage adapter, update web imports; Expo scaffold, theme, Settings with SecureStore | 1 | `make check` green and Pages build unchanged; app boots; a live API call returns the dashboard |
| 1 | #2 | Assistant screen: chat, cards as tables, Confirm/Undo, model picker | 1 | "Where did my money go this month?" draws a table; an add waits for Confirm |
| 2 | #3 | Ledger, Review, Dashboard, Budgets, Goals, Accounts, Income, Savings | 2 | same numbers as web for the same data; budgets match to the paisa |
| 3 | #4 | Voice in and out with `expo-audio` | 1 | spoken code-mix adds 2 review entries; a nudge plays aloud |
| 4 | #5 | CSV import and review queue on device | 0.5 | re-import adds zero rows |
| 5 | #6 | Device QA, EAS builds, safe areas, keyboard | 1.5 | the 15-minute script passes on Android and iOS |

## Checks

- Every phase: `tsc --noEmit`, the core's unit tests, and a device run of the phase's "done when".
- Phase 0 also runs `make check` and the Pages build to prove the web app did not regress.
- Phase 5 runs the manual script on both platforms.

## Risks

- The workspace migration rewrites every `@/lib` import in `web/src`; the codemod is verified by
  typecheck, the demo and Sarvam probes, and the static build.
- Next 15 needs `transpilePackages` for a TypeScript workspace package or the build fails.
- Metro and hoisted `node_modules` can break module resolution; the metro config above fixes it.
- `expo-audio` may need a development build (EAS) instead of Expo Go.
- The Sarvam key lives in SecureStore on device and is sent only to `api.sarvam.ai`.
- A phone on the LAN needs the API host in the base URL, and that origin in `WEB_ORIGIN`.
- iOS builds need macOS or EAS.
- The agent can typecheck and test; only a real device settles mic permissions, audio, keyboard
  and safe areas.

## Branch and commits

Work on `feat/react-native-app`, one commit per phase, `type(scope): summary`, merge to `main`
when CI is green.
