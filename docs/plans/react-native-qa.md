# Mobile QA script

The 15-minute pass on a real device that closes Phase 5. Nothing here has run in the sandbox —
the app was typechecked only, because `expo export` runs out of memory there.

## Before you start

- [ ] API running (`make dev`) and reachable from the phone (`http://<lan-ip>:8000/docs` opens)
- [ ] `EXPO_PUBLIC_API_URL` points at that host
- [ ] A Gullak account on that API (email + password) to sign in with
- [ ] A Sarvam key with credits, pasted in Settings
- [ ] Demo data loaded (web app → Load demo data, same account), or a fresh signup

## The pass

| # | Do | Expect |
| --- | --- | --- |
| 1 | Open the app on a cold start | The login screen; wrong password shows the API's message; a right one lands on the tabs |
| 1b | Kill and reopen after signing in | Straight to the tabs, no login flash |
| 2 | Settings → paste the key → Save key → kill and reopen | The key is still there ("A key is saved on this device") |
| 3 | Settings → switch to Deep → reopen | Deep is still selected |
| 4 | Assistant → "Where did my money go this month?" | A reply with a table of categories from the ledger |
| 5 | Assistant → "Aaj Swiggy pe 380 aur auto ko 90" | Two entries proposed; nothing added until Confirm |
| 6 | Tap Confirm | "Done", Undo appears |
| 7 | Tap Undo | "Undone"; the two entries are gone from Ledger |
| 8 | Assistant → Speak → say the same line → Stop | The transcript is sent; entries are proposed again |
| 9 | Deny the microphone permission first, then Speak | A readable message, and typing still works |
| 10 | Assistant → Listen on a reply | Audio plays (Bulbul); a second tap replays it |
| 11 | Dashboard | Same numbers as the web dashboard for the same period |
| 12 | Dashboard → a stat tile | Opens Ledger filtered to that figure |
| 13 | Ledger → Quick add "chai 20" | Preview shows ₹20, in/out and merchant before Add |
| 14 | Ledger → open a row → change the category → save | The row updates; Dashboard reflects it |
| 15 | Budgets → add a category budget → reopen | The budget persists; pace bar shows |
| 16 | Goals → add ₹1,000 to a goal | Progress and projected finish move |
| 17 | Import → paste a CSV → Preview | Rows with duplicates flagged; Import N rows commits |
| 18 | Import the same CSV again | "Nothing new was added" — zero rows imported |
| 19 | Review → pick a category → Confirm (or bulk apply) | Row leaves the queue; appears in Ledger |
| 20 | Rotate / small screen (360×800) | No clipped headers, keyboard does not cover the composer |

## Device matrix

| Device | OS | Result |
| --- | --- | --- |
| Android phone | latest stable | |
| iPhone | latest stable | |

## Known gaps before the pass

- The import screen takes pasted CSV text; a file picker needs `expo-document-picker`.
- Metro resolution of the workspace core is unproven here — if `expo start` cannot find
  `@gullak/core`, check `metro.config.js` (`watchFolders`, `nodeModulesPaths`).
- Android cleartext HTTP to a LAN API may need `expo-build-properties` (`usesCleartextTraffic`)
  or an HTTPS tunnel.
