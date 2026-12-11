# Stubady — Agent Guide

Independent packages: `server` (Bun + Express + Prisma + pgvector/Redis/BullMQ/LangChain), `mobile` (Expo 55 + React Native + Expo Router + Better Auth, Node + npm), and `web` (Vite + React + Tailwind marketing site, Bun + oxlint). No workspaces — each folder is standalone with its own package manager.

For interface changes, reuse the mobile theme in `mobile/src/theme.ts` or the web styles in `web/src/index.css`, according to the package you are editing.

## Project Structure — Independent Packages (No Bun Workspaces)

```
Ai-Study-Buddy/
├── server/   # Bun API — src/index.ts, Prisma, BullMQ workers (independent package)
│   ├── eslint.config.js / .prettierrc / .prettierignore  # local lint/format
│   └── package.json / bun.lock  # run `bun install` inside server/
├── mobile/   # Expo app — src/app/ (Expo Router), src/features/, src/components/ (independent package)
│   ├── eslint.config.js / .prettierrc / .prettierignore  # local lint/format
│   └── package.json / package-lock.json  # run `npm install` inside mobile/
├── web/      # Marketing site — Vite + React + Tailwind SPA (independent package)
│   ├── .oxlintrc.json  # lint config (oxlint, not eslint; no prettier)
│   └── package.json / bun.lock  # run `bun install` inside web/
└── docker-compose.yml # postgres (pgvector:pg18) + redis:7  (dev: DB only)
```

`server/`, `mobile/`, and `web/` are **completely independent** — no `workspaces` field, each has its own lint/format config, lockfile (`server/bun.lock`, `mobile/package-lock.json`, `web/bun.lock`) and `node_modules`. Run `bun install` inside `server/`, `npm install` inside `mobile/`, and `bun install` inside `web/` separately. No root `package.json` — each package is installed independently.

## Commands — per package (Bun for server, npm for mobile)

```bash
bun install --cwd server             # install server only
npm install --prefix mobile          # install mobile only (mobile uses npm, not bun)
bun install --cwd web                # install web only (web uses bun, not npm)
# alternative: `cd server && bun install` / `cd mobile && npm install` / `cd web && bun install`

bun run --cwd server lint            # eslint . inside server/ (uses server/eslint.config.js)
bun run --cwd server lint:fix
bun run --cwd server format          # prettier inside server/
npm run --prefix mobile lint         # eslint . inside mobile/ (uses mobile/eslint.config.js)
npm run --prefix mobile lint:fix
npm run --prefix mobile format
bun run --cwd web lint               # oxlint inside web/ (uses web/.oxlintrc.json; no prettier)
bun run --cwd web build              # tsc -b + vite build (also typechecks web)

bun run --cwd server dev:api
bun run --cwd server dev:worker     # ingestion worker (separate process; run alongside dev)
npm run --prefix mobile start
bun run --cwd web dev

bun --cwd=server x prisma migrate dev # create migration (or `cd server && bunx prisma migrate dev`)
bun --cwd=server x prisma generate    # regenerate client (also postinstall)

# Mobile / Expo — ALWAYS use expo install for SDK-compatible versions
npx --prefix mobile expo install <pkg>  # or `cd mobile && npx expo install <pkg>`
npm run --prefix mobile start        # or `cd mobile && npx expo start`
npx --prefix mobile expo-doctor      # or `cd mobile && npx expo-doctor`
npx --prefix mobile eas build --profile development --platform android  # or eas build
```

Run `bun run --cwd server lint` + `bun run --cwd server format:check`, `npm run --prefix mobile lint`, and `bun run --cwd web lint` (plus `bun run --cwd web build` if TS changed) before declaring any task done.

## Server conventions

- Runtime: `Bun` + `Express 5`, API entry `server/src/index.ts` (re-exports `server/src/app.ts` for tests), worker entry `server/src/worker.ts` (BullMQ ingestion, separate process).
- DB: Prisma 7 with `pgvector` (`vector(1536)` for `text-embedding-3-small`), datasource `postgresql` + `extensions=[vector]`. Config in `server/prisma7.config.ts`, schema `server/prisma/schema.prisma`.
- Infra: `ioredis` + `BullMQ` (ingestion queue), `pino` + `pino-http` (redacted), `helmet`/`compression`/`express-rate-limit`+`rate-limit-redis`.
- Auth: Better Auth (`src/lib/auth.ts`, `prismaAdapter`; session cookie + `bearer` plugin). `requireAuth` resolves the session via `auth.api.getSession`, accepts `Authorization: Bearer` and the `x-access-token` fallback; purge-on-user-delete lives in `databaseHooks` (no webhooks).
- AI: `LangChain` + `LangGraph` + `OpenAI` (chat + embeddings), `Firecrawl` for web sources, R2 (S3) for PDFs.
- Structure: `src/config/`, `src/constants/`, `src/lib/`, `src/middlewares/`, `src/routes/`, `src/controllers/`, `src/services/`, `src/repositories/`, `src/schemas/`, `src/queues/`, `src/workers/`, `src/processors/`, `src/utils/`.
- Env: validated with `zod` in `src/config/env.ts` (loads `.env` then `.env.development`). Never hardcode secrets — use `env.*`.
- No `console.log` — use `pino` logger. Keep comments minimal — explain _why_, not _what_.

## Mobile conventions — Expo has changed, do not trust training data

Before writing any Expo/EAS/React Native code:

1. Read `expo` major version from `mobile/package.json` (currently `~55.0.31`).
2. Fetch matching docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch `https://docs.expo.dev/llms.txt` and follow its links. Never answer from memory.

- Navigation: **Expo Router only**. Routes in `mobile/src/app/` — every file is a screen, `_layout.tsx` defines navigators. Keep components/hooks/utils outside `src/app/`. Import `Link`, `router`, `useLocalSearchParams` from `expo-router`.
- `ios/` and `android/` are CNG (Continuous Native Generation) — never create/edit by hand; configure via `mobile/app.config.ts` and config plugins.
- Expo Go only has bundled natives — after adding native code, build dev client: `npx --prefix mobile expo run:android|ios` or `eas build --profile development`.
- Prefer Expo modules over third-party libs. Check `https://docs.expo.dev/versions/latest/index.md` before adding deps.
- State: `zustand` + `@tanstack/react-query` + `zod` + `react-hook-form`.
- Auth: Better Auth client in `mobile/src/lib/auth-client.ts` (`expoClient` + `emailOTPClient`; Bearer token in SecureStore via `useBearerToken()` for `apiRequest`). Google sign-in is native (`@react-native-google-signin/google-signin` idToken → `signIn.social`) — needs a dev build, never Expo Go. Email verification is mandatory server-side (`requireEmailVerification`); pending verifications persist in SecureStore.
- Path alias `@/*` → `mobile/src/*` (`tsconfig.json`).
- `experiments.reactCompiler` is on in `mobile/app.config.ts` — components are auto-memoized; fix render churn at the source (subscriptions, data identity) instead of hand-memoizing.
- Pushed screens hide the native header (`headerShown: false`) and render a custom JS back bar (`router.back()` + `SymbolView` chevron) — see `(tabs)/index.tsx`, `study-set/[id].tsx`, `deck/[id].tsx`, `chat/[id].tsx`.
- The tab bar is the standard Expo Router `Tabs` (`(tabs)/_layout.tsx`, surface background + 1px top border) — every tab screen must still clear it with safe-area-aware bottom padding (list `paddingBottom`, FAB `bottom`), or content/buttons end up underneath it.
- Secondary action + status rows share one 44h baseline: filled pill = tappable action, dot + text = non-interactive status (see `resumeRow` in `(tabs)/index.tsx`). Do not put a second filled `Chip` next to the action pill — `Chip` carries `alignSelf: flex-start` and mismatched metrics.
- OTA-safe by default: prefer JS-only changes (styles, JSX, existing deps) so updates ship via EAS Update without a rebuild. New native modules, config plugins, or `app.config.ts` changes require a new build — flag this before doing it.

## Building with EAS

```bash
npx --prefix mobile eas build --profile development --platform android
npx --prefix mobile eas build --profile preview --platform android
npx --prefix mobile eas update   # OTA (EAS Update; updates.url in mobile/app.config.ts)
```

Profiles in `mobile/eas.json` (development/preview/production).

## Env & secrets

- Never commit `.env` / `.env.development`. Examples in `server/.env.example` + `mobile/.env.example`.
- `docker-compose.yml` uses local dev creds `myuser/mypassword` — do not reuse in production.
- Mobile `EXPO_PUBLIC_*` vars are inlined at build time via `mobile/src/config/env.ts`.

## Rules

- When asked to commit, group related changes and use professional Conventional Commit messages. Start with the appropriate type, add a scope when helpful, and write a concise imperative subject, such as `fix(mobile): restore the session after Google sign-in` or `docs: clarify local setup`. Use `fix` for bug fixes, `feat` for features, and `chore` for maintenance.
- Each package owns its lint/format — `server/eslint.config.js` / `server/.prettierrc`, `mobile/eslint.config.js` / `mobile/.prettierrc`, and `web/.oxlintrc.json` (oxlint, no prettier) are independent (no root delegation).
- Do not use `yarn`/`pnpm add` — use `npx --prefix mobile expo install` (mobile) or `bun add` (server) and verify SDK compatibility.
- Keep lockfiles per package (`server/bun.lock`, `mobile/package-lock.json`); do not delete.
- For Prisma changes: edit `server/prisma/schema.prisma`, then `bun --cwd=server x prisma migrate dev` and verify `prisma generate`.
- For new routes/screens: follow existing `repositories → services → controllers → routes → schemas` (server) and `src/features/*/api.ts` + `src/app/` (mobile) patterns.
- For web: Bun + Vite SPA (`web/`), lint with `oxlint` (`bun run --cwd web lint`), typecheck via `bun run --cwd web build`. Hash routes live in `web/src/router.ts` (`home` / `privacy` / `delete-account`); keep marketing claims in `web/src/pages/Home.tsx` consistent with shipped app features.
