# Gullak mobile (Expo)

The React Native app for Gullak. Every rule, number and Sarvam call comes from
`packages/core` (`@gullak/core`) — the same code the web app imports — so the two apps cannot drift.

## Run it

```bash
npm install                 # at the repo root: installs core, web and mobile
make dev                    # the FastAPI service on :8000
cd mobile
EXPO_PUBLIC_API_URL=http://<your-lan-ip>:8000 npx expo start
```

The phone must reach the API host on the same network. Without `EXPO_PUBLIC_API_URL` the app
starts but every request fails, because the browser-only demo store is web-only.

Open **Settings** in the app and paste a [Sarvam API key](https://indus.sarvam.ai/key-management);
it is kept in SecureStore (the keychain on iOS, EncryptedSharedPreferences on Android), never in
AsyncStorage. Pick **Fast** or **Deep** there too.

## Layout

```
mobile/src/
├── app/                 expo-router routes
│   ├── _layout.tsx      root stack, hydrates storage, sends a signed-out user to /login
│   ├── login.tsx        email + password sign in / sign up (api.login, api.signup, setToken)
│   ├── (tabs)/          Assistant · Dashboard · Ledger · Settings
│   └── budgets.tsx, goals.tsx, accounts.tsx, income.tsx, savings.tsx, review.tsx, import.tsx
├── components/          assistant/ · dashboard/ · ledger/ · money/ · import/ · review/ · sarvam/
├── api.ts               configures the core api client (base URL, 401 handler)
├── storage.ts           AsyncStorage + SecureStore adapter for the core
└── theme.ts             the design tokens from web/src/styles/_tokens.scss
```

## Checks

```bash
cd mobile && npx tsc --noEmit -p .     # what CI runs
```

## Builds

`eas.json` defines three profiles: `development` (dev client), `preview` (internal, APK on
Android) and `production`. One-time setup on your machine: `npx eas init` (links the project to
your Expo account), then:

```bash
npx eas build --profile preview --platform android
npx eas build --profile preview --platform ios      # needs an Apple account
```

`expo-audio` records the mic, so a development build is the reliable way to test voice; the
permission strings are already in `app.json`.
