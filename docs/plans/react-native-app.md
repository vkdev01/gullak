# React Native app — port plan

**Status:** planned, not started. **Branch:** `feat/react-native-app`.
**Out of hackathon scope:** this is post-30-December work; the web app stays the submission.

## Goal

A React Native (Expo) client for Gullak on Android and iOS that shares all data and agent logic
with the web app. Same screens, same numbers, same Sarvam calls — a native shell around the
existing core.

## Scope

Screens: Assistant (default), Dashboard, Ledger, Review, Budgets, Goals, Income, Savings,
Accounts, Import, Settings, Login.

Not in scope: the localStorage demo store, the command palette and keyboard shortcuts, PDF
statements and SMS parsing (MVP 3), offline sync.

## Reuse map

| Layer | Lines | Reuse | What changes |
| --- | --- | --- | --- |
| `api/` FastAPI service | — | 100% | nothing |
| `web/src/lib/sarvam` | 1,363 | 100% | nothing; plain `fetch` |
| `plan`, `budgets`, `recurring`, `csv`, `format`, `merchants`, `flows` | ~2,200 | 100% | nothing; no DOM calls |
| `web/src/lib/api/types.ts` | 270 | 100% | nothing |
| 11 of 14 hooks | ~800 | 100% | nothing; React state over the api client |
| `useSarvamKey`, `useChatModel`, `useAgent` | — | small edit | `localStorage` → storage adapter, `window` events → emitter |
| `web/src/lib/api/client.ts` | 57 | small edit | storage swap, 401 redirect via a router hook |
| 49 components + 28 SCSS modules | 4,567 | logic only | JSX and SCSS rewritten as RN views + StyleSheet |
| `MicButton`, `SpeakButton` | — | rewrite | `MediaRecorder`/`Audio` → `expo-audio` |
| `web/src/lib/api/demo.ts` | 1,143 | dropped | the app talks to FastAPI instead |
| `useHotkeys` | — | dropped | desktop only |

## Target layout

```
gullak/
├── api/                  unchanged
├── web/                  imports the shared core
├── mobile/               Expo app (expo-router)
│   ├── app/              routes: (tabs)/assistant, ledger, dashboard, budgets, goals, …
│   └── src/              screens, components, theme.ts (from _tokens.scss)
└── packages/core/        shared TS: api types + client, sarvam, plan, budgets, recurring, csv
```

Storage is an adapter interface — `getItem`, `setItem`, `removeItem`, `subscribe` — implemented
with `localStorage` on web and AsyncStorage on mobile. That one interface is what makes the hooks
portable.

**Open decision:** extract `packages/core` as a workspace package (recommended — one source of
truth) or copy `web/src/lib` into `mobile/src/lib` for speed. The plan below assumes extraction.

## Phases

Estimates are supervised-agent days for one developer (7 in total; 31 manual).

| Phase | Issue | Work | Days | Done when |
| --- | --- | --- | --- | --- |
| 0 | #1 | Extract `packages/core`, storage adapter, Expo scaffold, theme, Settings with SecureStore | 1 | `make check` still green; app boots; a live API call returns the dashboard |
| 1 | #2 | Assistant screen: chat, cards as tables, Confirm/Undo, model picker | 1 | "Where did my money go this month?" draws a table; an add waits for Confirm |
| 2 | #3 | Ledger, Review, Dashboard, Budgets, Goals, Accounts, Income, Savings | 2 | same numbers as web for the same data; budgets match to the paisa |
| 3 | #4 | Voice in and out with `expo-audio` | 1 | spoken code-mix adds 2 review entries; a nudge plays aloud |
| 4 | #5 | CSV import and review queue on device | 0.5 | re-import adds zero rows |
| 5 | #6 | Device QA, EAS builds, safe areas, keyboard | 1.5 | the 15-minute script passes on Android and iOS |

## Checks

- Every phase: `tsc --noEmit`, the core's unit tests, and a device run of the phase's "done when".
- Phase 0 also runs `make check` to prove the web app did not regress.
- Phase 5 runs the manual script on both platforms.

## Risks

- `expo-audio` may need a development build (EAS) instead of Expo Go; budget for that in Phase 3.
- The Sarvam key lives in SecureStore on device; it is sent only to `api.sarvam.ai`.
- A phone on the LAN needs the API host in the base URL, and that origin in `WEB_ORIGIN`.
- iOS builds need macOS or EAS.
- The agent can typecheck and test; only a real device settles mic permissions, audio, keyboard
  and safe areas.

## Branch and commits

Work on `feat/react-native-app`, one commit per phase, `type(scope): summary`, merge to `main`
when CI is green.
