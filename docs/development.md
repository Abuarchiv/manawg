# Development

Reference for working on the code. Start with [CONTRIBUTING.md](../CONTRIBUTING.md) for the
workflow and conventions, and [architecture](architecture.md) for how the app is built.

The stack: Next.js 16 App Router, React 19, Supabase Auth, PostgreSQL via Drizzle, Tailwind 4
with shadcn/Base UI, Playwright and `node:test`.

## Layout

```text
apps/web/
  src/app/        routes only: pages, layouts, API handlers (thin, call core/features)
  src/core/       domain-neutral building blocks: db, auth, guards, http, hooks, offline, sync, notifications, infra,
                  utils, validators, i18n (server-side translation), mail (SMTP/Resend transport, templates)
  src/composition/ cross-feature reads (dashboard, activity, export)
  src/features/   vertical slices (chat, chores, events, expenses, inventory, announcements, shopping)
                  a feature may import components/, core/, shared/ and itself, never another feature
                  features/<x>/server/ holds database and server-only code (import 'server-only')
  src/components/ reusable UI: ui/ (shadcn), app/ (shell, PWA, theme), wg/ (WG-wide),
                  auth/ (sign-in, sign-up, password-reset forms), brand/ (splash screen), entry/ (signed-out entry app, WG welcome)
  src/i18n/       next-intl request configuration and message types
  src/fixtures/   in-memory fixture build for e2e (see Fixture mode); only src/app/ imports it
  src/shared/     framework-light utilities (lib/, i18n/, fonts, css): theme, brand, analytics
  public/         static files: service worker, icons, mail images (the PWA manifest is `src/app/manifest.ts`)
  drizzle/        SQL migrations (`pnpm --filter @manawg/web db:generate` / `db:migrate`)
  e2e/            Playwright specs (fixture mode needs no database)
  tests/          node:test suites that are not colocated with a module
  scripts/        CI gates (architecture, bundle budget, analytics privacy, preview/release workflow checks), the migrator
                  (`db-migrate*`), `selfhost/` (Docker setup and cron) and `real-stack/` (see below)
  components.json shadcn registry configuration
  vercel.json     cron schedule and settings for Vercel deployments
  playwright*.ts  Playwright configs: default, and WebKit against the fixture build
apps/mobile/      native app for iPhone and Android (Expo), see below
docs/             architecture, self-hosting, backup and recovery, brand/ (design language, glossaries per language)
docker/           self-hosting stack: setup, gateway, backup, restore and smoke test (with compose.yaml),
                  `portainer/` (the same stack as a Portainer stack, with a drift check)
supabase/templates/  Auth mail templates (HTML, subjects) used by the Docker stack and hosted Supabase;
                     generated from `source/` and the `auth-mail.ts` catalogs by `pnpm --dir apps/web i18n:generate`
scripts/          maintenance scripts: `generate-brand-assets.mjs` (icons from the brand mark),
                  `generate-tab-icons.mjs` (tab bar icons of the native app),
                  `generate-currency-names.mjs` (currency names of the native app),
                  `supabase-auth-templates.mjs` (push the mail templates to a hosted Supabase project),
                  `check-repo-files.mjs` (allowed top-level entries, no local files; part of `pnpm lint`),
                  `release-notes.mjs` (CHANGELOG.md format and version check; part of `pnpm lint`)
.github/          CI workflows, issue and PR templates
openspec/         behaviour specs per capability
```

Root files: `compose.yaml` and `Dockerfile` (self-hosting image), `portainer-template.json`
(Portainer app template for `docker/portainer/compose.yaml`), `biome.json` (lint and format),
`knip.json` (unused code check), `.vercelignore`.

## Prerequisites

- Linux, macOS, or Windows via WSL2; the package scripts assume a POSIX shell.
- Node 24 (`.nvmrc`, `engines.node: 24.x`).
- pnpm 9.15.9 (`packageManager: pnpm@9.15.9`; `corepack enable` picks it up). Node 25 and later
  do not ship Corepack: install it once with `npm install -g corepack`.
- Nothing else for fixture mode (`dev:fixtures`, see [Fixture mode](#fixture-mode-no-database)).
- For sign-in and a real database: Docker for the [self-hosting stack](self-hosting.md#docker), or
  a Supabase project of your own that serves no users.

## Local setup

```sh
pnpm install
pnpm --filter @manawg/web dev:fixtures         # http://localhost:3000, needs no .env.local
```

`dev:fixtures` serves sample WGs from memory (see [Fixture mode](#fixture-mode-no-database)).
For anything behind sign-in, run against a real backend: your own Supabase project with
`pnpm dev`, or the Docker stack (`docker compose up -d --build`, no hot reload) from the
[self-hosting guide](self-hosting.md#docker).

```sh
cp apps/web/.env.example apps/web/.env.local   # only for a real backend
pnpm dev                                       # http://localhost:3000
```

Minimum variables in `apps/web/.env.local` (`checkEnv` in `src/core/infra/env.ts`, logged once at boot):

| Variable | Why |
| --- | --- |
| `POSTGRES_URL` (or `DATABASE_URL`) | Runtime database. Remote URLs need an explicit port; TLS is enforced (`src/core/db/connection.ts`). |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Auth. Without them every `/wg/*` page redirects to `/login`. |
| `MEMBER_SESSION_SECRET` | Signs calendar feed URLs and unsubscribe links (`openssl rand -hex 32`). Not used for normal API access. Rotate by moving the old value to `MEMBER_SESSION_SECRET_PREVIOUS`, so existing feeds and links keep working. |

In production `SUPABASE_SERVICE_ROLE_KEY` is also required (account deletion, Supabase image storage).

Optional features degrade when unset and are reported as `[env] DEGRADED ...`: Upstash rate
limiting (`UPSTASH_REDIS_REST_*`, fails open outside production), Web Push (`VAPID_*`,
`NEXT_PUBLIC_VAPID_PUBLIC_KEY`), a half-filled APNs setup (`APNS_*`), image uploads
(`SUPABASE_STORAGE_BUCKET` with `SUPABASE_SERVICE_ROLE_KEY`). Every variable the app reads is described in `apps/web/.env.example`. Variables
that only CI and test runs use are listed under [Opt-in test gates](#opt-in-test-gates). Never
commit or print env values.

### API changes and installed apps

The native app calls the same `/api` routes as the web app, but an installed version stays on a
phone for months. Only add fields and routes. Before removing or changing one that a released app
uses, raise `MIN_APP_VERSION` (`apps/web/src/shared/lib/min-app-version.ts`), and only once a newer
app can be installed. `/api/health` reports it as `minAppVersion`, also while it answers 503.
`apps/web/tests/native-api-contract.test.ts` lists every route the app calls and fails when one is
gone, or when the app calls a route that is not on the list. It sees routes and methods, not fields.

A request without `currency` is recorded in the flat's currency. Native apps built before flats had
their own currency always send `EUR` and show the euro sign, so `MIN_APP_VERSION` is 1.2.0, the
first one that follows the flat.

### Database migrations

```sh
DATABASE_MIGRATION_URL=... pnpm --filter @manawg/web db:migrate   # apply pending migrations
DATABASE_MIGRATION_URL=... pnpm --filter @manawg/web db:check     # verify schema + ledger only
```

`scripts/db-migrate.mjs` does not read `.env` files; export the variable in the shell. It
resolves `DATABASE_MIGRATION_URL` first (then `POSTGRES_URL`/`DATABASE_URL`, then the
non-pooling pair) and only accepts a Supabase session connection on port `5432` (direct host `*.supabase.co` or the
session pooler `*.pooler.supabase.com`), with `sslmode` as the only query parameter. The
transaction pooler port `6543` is rejected.
The Docker stack migrates itself on every start (`scripts/selfhost/setup.mjs` with
`MANAWG_SELF_HOSTED=true`, which only skips the Supabase URL check; the server still needs the `anon` and `authenticated` roles, which the stack's `supabase/postgres` image provides).

New migrations: edit the table definition in `src/core/db/schema/` (`schema.ts` re-exports those files) or in one of the
`src/core/db/schema-*.ts` files (inventory, invites, mail log, statement emails, change versions), then run `pnpm --filter @manawg/web db:generate`
(drizzle-kit; `drizzle.config.ts` lists every schema file and loads `.env` via `dotenv/config`).

### Fixture mode (no database)

The app can run against in-memory fixtures from `src/fixtures/` (two fixture WGs, share codes
`MTE8PZAT` and `SMKETEST`). `isE2EDbDownMode()` (`src/fixtures/mode.ts`) only switches on when all
of these hold: `E2E_FIXTURE_MODE=true` (or `NODE_ENV=test`), `NEXT_PUBLIC_DB_DOWN=true`,
`CI=true`, `VERCEL` not `1`, `VERCEL_ENV` not `production`, and neither `POSTGRES_URL` nor
`DATABASE_URL` set. It trusts the plain `x-manawg-expected-member-id` header without real
authentication, so it can never activate on a Vercel deployment. `test:e2e:fixtures` sets all of
this and builds an isolated server on port `3101` (`E2E_PORT`). `pnpm --filter @manawg/web
dev:fixtures` sets the same for `next dev` on port `3000`: open
[localhost:3000/wg/MTE8PZAT](http://localhost:3000/wg/MTE8PZAT) to click through a sample WG.
Sign-in and saving to a database are not available there.

Only `src/app/` (including `src/proxy.ts`) imports `src/fixtures/`, through one seam per
entry: `resolveFixtureRequest` in the proxy (`src/proxy.ts`) answers fixture API reads and `POST /api/wg`
before any route runs, `loadFixtureWgView` feeds the WG layout and chat page,
and the WG layout hands the first fixture member to the provider as the initial identity, without
`authUserId`: the provider is not server-verified there and confirms the account through the member
lookup like in the app. The fixture API answers as the account `FIXTURE_AUTH_USER_ID`
(`src/fixtures/data.ts`): `GET /api/wg/[code]` reports it as `authUserId` and `GET /api/wg/mine`
lists the fixture WGs. The API client needs no fixture switch: it always sends
`x-manawg-expected-member-id`, which the fixture API reads as the caller. Core, components and features receive plain options (`requireWgSignIn`)
and never see fixture mode. Specs that seed the offline queue or open `/offline` before visiting a
WG store that account as `manawg_account` first (`seedLocalAccount` in `e2e/support/helpers.ts`).

## Texts and translations

User-facing text lives in `apps/web/src/shared/i18n/messages/<locale>/*.ts`, never in components,
and every key needs every locale. Each language follows its glossary in `brand/`, for example the
[English](brand/glossary-en.md) one. The `i18n-literal` check in
`apps/web/scripts/check-architecture.mjs` fails on German UI copy outside the catalogs;
`// i18n-ignore <reason>` is only for technical literals such as stored keys. Server texts (push,
mail, export, activity feed) are written in the recipient's language. `tests/i18n-catalog.test.ts`
(part of `pnpm test:unit`) enforces equal keys and ICU argument names in every locale.
To add a language, follow [Adding a language](../CONTRIBUTING.md#adding-a-language).

## Native app

`apps/mobile` is the iPhone and Android app: React Native with Expo and Expo Router. It covers
sign-in, creating and joining a flat (also from an invitation link), the start screen with the
noticeboard, the shopping list, the plan with chores and events, expenses, the chat, notifications,
account deletion and reports; everything else opens in the browser.

- It is its own pnpm workspace with its own lockfile, so the web build, the Docker image and the
  root `pnpm install` never load React Native. Run `pnpm install` inside `apps/mobile`.
- It talks to the same `/api` routes as the web app. The platform's cookie store keeps the session
  cookies, and writes name the server as their `Origin`.
- `@/` points to `apps/web/src`: the app reuses pure logic and the message catalogs from there.
  A module it imports must not pull in the database, Next.js or the DOM. `~/` is the app's own `src`.
  The app runs in Hermes, not in Node like the tests. It lacks `Intl.RelativeTimeFormat`,
  `Intl.Segmenter`, `Intl.DisplayNames`, `formatRange`, `toSorted` and `crypto.randomUUID`;
  `src/lib/polyfills.ts` fills the gaps the app runs into. When a screen uses a module for the first
  time, open it once in the app.
  Texts only the app needs are in `src/lib/native-messages/`, one file per language of the register;
  `tests/i18n-catalog.test.ts` in `apps/web` checks them with the web catalogs.
- The look is the web app's ([Native app](brand/design-language.md#native-app) in the design language).
  Colours and radii are in `src/lib/theme.ts` under the names of `globals.css`; person colours come
  from `apps/web/src/shared/lib/member-color.ts`, which the web `MemberAvatar` uses as well. The
  photos of things are read from `apps/web/public/things` (Metro watches that folder) and matched
  by `@/shared/things`. Fonts are Mona Sans and Newsreader from `@expo-google-fonts`, imported
  per weight so that only three files ship. The tab bar icons in `assets/tabs` are drawn by
  `node scripts/generate-tab-icons.mjs` (it uses the `sharp` that comes with Next.js in the web package).
  Hermes has no currency names, so `node scripts/generate-currency-names.mjs` writes them to
  `src/lib/currency-names.json`; run it again after a change to the currencies or languages.
- `.github/workflows/mobile.yml` checks it. That workflow is separate from `ci.yml`, so a problem
  in the app does not block a web release. Only the list of routes the app calls is part of `ci.yml`
  (see [API changes and installed apps](#api-changes-and-installed-apps)).

```sh
cd apps/mobile
pnpm install
EXPO_PUBLIC_API_URL=http://192.168.0.10:3000 pnpm start   # your computer's address; default is app.manawg.com
pnpm typecheck
pnpm test                         # unit tests of the money and retry logic
pnpm bundle                       # the JavaScript for both platforms, as in CI
```

A build for another server sets these variables:

| Variable | Meaning |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | The server the app talks to |
| `EXPO_PUBLIC_LEGAL_URL` | Site with your `/datenschutz`, `/agb` and `/impressum`; without it the app shows no legal links |
| `EXPO_PUBLIC_SUPPORT_EMAIL` | Address behind "Contact"; without it the row is left out |
| `EXPO_PUBLIC_UPDATE_URL` | Where "Update" and the row about a new version lead (default manawg.com, on Android its download page) |
| `GOOGLE_SERVICES_JSON` | Path to the `google-services.json` of your Firebase project. Without it the Android app builds, but gets no push |
| `APPLE_FREE_TEAM` | `1` for a build signed with a free Apple ID, which may not use push or open links: both are left out |

`app.config.ts` reads the last two, and claims the `/invite/` links of an `EXPO_PUBLIC_API_URL` with
HTTPS on its usual port. What the server needs for links and push is in
[Native apps](self-hosting.md#native-apps). "Flat and account" has a switch for
notifications only in a build with push, and says so when the server has none. `src/lib/push-registry.ts` notes the token and the
flats the server knows, so a start registers only what is new; the choice stays on the phone after a
sign-out, the registration does not.

The app compares its version with `minAppVersion` of `/api/health` and goes on without an answer.
`latestAndroidVersion` is the newest APK people can download: an older Android app shows a row on the
start page that leads to it. Raise `LATEST_ANDROID_VERSION` in the same file after publishing one.

The workflow "Android" (`.github/workflows/android.yml`) builds that APK. Start it by hand with a build
number higher than the last one. The file it leaves carries the public debug signature: sign it with
`apksigner` and your own release key before you publish it, since Android installs an update only over an
app with the same signature. The key stays off GitHub. For push, store the content of your
`google-services.json` as the repository secret `GOOGLE_SERVICES_JSON`.

`api()` refuses to send insults to a flat (`src/lib/text-filter.ts`) with the code `text_blocked`, and
whom somebody hides is kept on the phone only (`src/lib/hidden-members.ts`). `useChores()` and
`useExpenses()` answer with those texts replaced already; any other text of a member goes through
`useShownText()`.

To look at screens without a device, export the web build and serve it as a single-page app:
`EXPO_PUBLIC_API_URL=<api> CI=1 npx expo export --platform web --output-dir <dir>`. The development
server's web preview works too, but it can keep serving old chunks after files change. The preview
draws the tab bar as a pill at the top and cannot scale text; the iOS Simulator and an Android
emulator are the reference for the tab bar, sheets, the system date picker and large text.

Add packages with `npx expo install <name>`, which picks the version for the SDK in use.

## Commands

```sh
pnpm install
pnpm dev                          # http://localhost:3000
pnpm lint                         # biome (whole repo) + repo-files, release-notes, architecture and wg-auth-invariant checks
pnpm --filter @manawg/web lint   # only the architecture and wg-auth-invariant checks, with biome limited to the web package
pnpm typecheck                    # runs next typegen first
pnpm --filter @manawg/web test:unit
pnpm build
pnpm --filter @manawg/web exec playwright install chromium   # once per machine
pnpm --filter @manawg/web test:e2e:fixtures   # full Playwright suite against a fixture build
```

The Playwright browser install is needed once per machine (on Linux use `--with-deps`). The
fixture suite builds the app first and takes a few minutes.

More scripts in `apps/web/package.json`:

| Command | What it runs |
| --- | --- |
| `pnpm test` (root) | The unit tests (`test:unit`); Playwright is `pnpm e2e` (dev server with your `.env.local`) |
| `pnpm --filter @manawg/web test:unit` | `node --test` over `src/**/*.test.mjs`, `src/**/*.test.ts` and `tests/*.test.ts` |
| `pnpm --filter @manawg/web dev:fixtures` | `next dev` in fixture mode, no database |
| `pnpm --filter @manawg/web test:e2e:fixtures` | Playwright against a production build in fixture mode (install Chromium once, see above) |
| `pnpm --filter @manawg/web test:e2e:webkit` | The fixture suite on WebKit (`playwright.webkit-fixtures.config.ts`); run weekly by `webkit.yml`, needs `playwright install webkit` once |
| `pnpm --filter @manawg/web test:e2e:account-delete-db` | Account deletion against a disposable loopback Postgres in `ACCOUNT_DELETE_TEST_URL` |
| `pnpm --filter @manawg/web test:db` | Database-backed unit tests against the loopback Postgres in `TEST_DATABASE_URL` (exits 2 when it is unset) |
| `pnpm --filter @manawg/web test:db-timeouts` | Runtime pool timeouts against a throwaway local Postgres (`RUN_DB_TIMEOUT_INTEGRATION=1` is set by the script) |
| `pnpm --filter @manawg/web test:db-upgrade` | Populated upgrade rehearsal: seeded memberships on the schema before `0045`, upgraded and then migrated again through `scripts/db-migrate.mjs` (exits 2 when `UPGRADE_TEST_DATABASE_URL` is unset) |
| `pnpm --filter @manawg/web test:coverage` | Every unit and database suite in one run with coverage, the pool timeout case included (needs `TEST_DATABASE_URL`, `initdb` and `pg_ctl`). Writes `coverage/lcov.info` and `coverage/tests.tap`, then `scripts/check-coverage-floor.mjs` fails on a money or invite file below its floor and on any skipped test. Run in `database.yml` |
| `pnpm --filter @manawg/web bundle:check` | Bundle budget (`scripts/check-bundle-budget.mjs`, needs a build) |
| `pnpm --filter @manawg/web analytics:check` | PostHog privacy contract (`scripts/check-analytics-privacy.mjs`) |
| `pnpm --filter @manawg/web analyze` | Build with the Next bundle analyzer |

### Real-stack checks and previews

Scripts that drive a production build against a local Supabase stack (sign-in, mails, every
module, fuzzing, load) are described in
[`apps/web/scripts/real-stack/README.md`](../apps/web/scripts/real-stack/README.md). They are
not part of CI.

The Auth mail templates, their subjects, the Compose subject lines and the push fallback in
`apps/web/public/sw.js` are generated: edit `supabase/templates/source/` and the
`messages/<locale>/auth-mail.ts` and `standalone.ts` catalogs, then run
`pnpm --dir apps/web i18n:generate`. `test:unit` fails while a generated file is stale. To look at
the templates, run `node supabase/templates/preview.mjs` (usage in the first lines of the file).

### Opt-in test gates

These tests skip themselves unless their variable is set. `pnpm test:unit` and `test:e2e:fixtures` never set them, because each needs something those lanes do not provide: a database, a public network, or real credentials. The database suites run in their own workflow (`.github/workflows/database.yml`) against a PostgreSQL service. Locally, `node scripts/test-db-setup.mjs <url>` (from `apps/web`) prepares a fresh loopback database for them: the Supabase roles, a minimal `auth` schema and every migration. The auth UI specs (`e2e/auth-ui.spec.ts`) are not gated: `test:e2e:fixtures` starts a second fixture server on `E2E_PORT` + 1000 built with a fake Supabase project (the specs answer its `/auth/v1` and `/api/auth` requests through page routes), so they run in CI.

| Variable | Enables | How to run | In CI? |
| --- | --- | --- | --- |
| `TEST_DATABASE_URL` | The database-backed suites listed in the `test:db` script of `apps/web/package.json` (scope checks per feature, ledgers, locks, invites, cron writes) | `TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/manawg_test pnpm --filter @manawg/web test:db`. The URL must be a disposable loopback Postgres prepared with `scripts/test-db-setup.mjs` | Yes, in `database.yml` |
| `RUN_DB_TIMEOUT_INTEGRATION` | The pool timeout case in `tests/runtime-pool.test.ts` | `pnpm --filter @manawg/web test:db-timeouts` (needs `initdb` and `pg_ctl` on the PATH and a non-root user) | Yes, in `database.yml` |
| `UPGRADE_TEST_DATABASE_URL` | The populated upgrade rehearsal in `tests/upgrade/` | `UPGRADE_TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55432/postgres pnpm --filter @manawg/web test:db-upgrade`. A loopback Postgres server whose user may create databases; the test creates and drops its own | Yes, in `database.yml` |
| `ACCOUNT_DELETE_TEST_URL` | `e2e/account-delete-db-*.spec.ts` (account deletion against real data) | `ACCOUNT_DELETE_TEST_URL=postgresql://postgres@127.0.0.1:55432/manawg_test pnpm --filter @manawg/web test:e2e:account-delete-db` (loopback host and explicit port required) | Yes, in `database.yml` |
| `OCR_RUNTIME_E2E` | The real Tesseract worker proof in `e2e/expense-ui-form.spec.ts` | `OCR_RUNTIME_E2E=true pnpm --filter @manawg/web test:e2e:fixtures e2e/expense-ui-form.spec.ts` | No, run by hand. It needs no network (the worker, WASM core and models come from the app's `public/tesseract`, copied from `node_modules` by `next.config.ts`) but loads the real OCR engine, which is slow |

Receipt scanning (OCR) ships the Tesseract model of every language in `LANGUAGES` (`apps/web/src/shared/i18n/locale.ts`). The browser fetches only the models the interface language needs: `deu` and `eng` always, plus the model of the interface language (`ocrLanguages`), so French or Polish receipts keep their accents without making the other languages download extra models, and a German receipt scanned with another interface language still reads.

`test:e2e:fixtures` and `dev:fixtures` set the fixture-mode variables themselves, so you never export them: `E2E_FIXTURE_MODE` and `NEXT_PUBLIC_E2E_FIXTURE_MODE` (`true`) and `NEXT_PUBLIC_DB_DOWN` (`true`, see [Fixture mode](#fixture-mode-no-database)). `E2E_PORT` (default `3101`) is the port of the fixture suite; set it to run the suite next to another server, for example `E2E_PORT=3221 pnpm --filter @manawg/web test:e2e:fixtures`. `BASE_URL` defaults to `http://localhost:$E2E_PORT`.

### Checks against a deployed instance (maintainers, optional)

Contributors need no Vercel or Supabase account for any of these. The specs run against a hosted deployment with real Supabase, and stay off unless you set them.

| Variable | Enables | How to run | Why not in CI |
| --- | --- | --- | --- |
| `PREVIEW_E2E` | `e2e/preview-protection.spec.ts` and the Preview branches of `e2e/smoke-launch.spec.ts` | Set by the `e2e-preview` job in `.github/workflows/preview.yml` against a trusted Vercel Preview URL (`BASE_URL`) with `VERCEL_AUTOMATION_BYPASS_SECRET` | Needs a deployed, protected Preview and the bypass secret |
| `REAL_PRODUCT_E2E` | The real-account path of `e2e/smoke-launch.spec.ts` | Same job as `PREVIEW_E2E`, or locally against a hosted `BASE_URL` with the `E2E_SUPABASE_*` credentials | Needs a hosted deployment and a real test account |
| `PUBLIC_ENTRY_E2E` | `e2e/public-entry-live.spec.ts` (hosted public entry) | `BASE_URL=<hosted origin> PUBLIC_ENTRY_E2E=true pnpm --filter @manawg/web exec playwright test public-entry-live.spec.ts` | Needs a deployed app on real Supabase |
| `AUTH_LIVE_E2E` | `e2e/social-login-live.spec.ts` (OAuth callback errors) | `BASE_URL=<hosted origin> AUTH_LIVE_E2E=true pnpm --filter @manawg/web exec playwright test social-login-live.spec.ts` | Needs a deployed app on real Supabase |
| `SUPABASE_AUTH_LIVE_E2E` | `e2e/supabase-auth-live.spec.ts` (live sign-in and session checks; needs `SUPABASE_AUTH_TEST_EMAIL`, `SUPABASE_AUTH_TEST_PASSWORD` and the member WG variables) | `BASE_URL=<hosted origin> SUPABASE_AUTH_LIVE_E2E=true pnpm --filter @manawg/web exec playwright test supabase-auth-live.spec.ts` | Needs a deployed app and real test credentials |
| `SUPABASE_AUTH_PASSWORD_RESET_SMOKE` | The no-session password reset page check in `e2e/supabase-auth-live.spec.ts` (sends no e-mail) | `BASE_URL=<hosted origin> SUPABASE_AUTH_PASSWORD_RESET_SMOKE=true pnpm --filter @manawg/web exec playwright test supabase-auth-live.spec.ts` | Needs a deployed app on real Supabase |

| Variable | Used for |
| --- | --- |
| `BASE_URL` | Origin of the deployed instance the specs above run against |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | Lets the specs pass the deployment protection of a Vercel Preview |
| `E2E_SUPABASE_URL`, `E2E_SUPABASE_PUBLISHABLE_KEY`, `E2E_SUPABASE_TEST_EMAIL`, `E2E_SUPABASE_TEST_PASSWORD` | Project and disposable test account for the real-account path of `smoke-launch.spec.ts` |
| `SUPABASE_AUTH_TEST_EMAIL`, `SUPABASE_AUTH_TEST_PASSWORD`, `SUPABASE_AUTH_TEST_MEMBER_WG_CODE`, `SUPABASE_AUTH_TEST_MEMBER_NAME`, `SUPABASE_AUTH_TEST_MEMBER_INVITE_TOKEN` | Test account and member WG for `supabase-auth-live.spec.ts` |

The `e2e-preview` job of the Preview workflow (`.github/workflows/preview.yml`) sets the six gate variables to `true`. While the repo variable `PREVIEW_GATE` is `on`, its jobs (`preview-source`, `db-supabase-preview`, `e2e-preview`) migrate and test the Preview deployment of the current `main` tip: the migration check after CI passed on a push to `main`, the migration check and the end-to-end tests when Vercel reports the Preview deployment.

## Quality gates

CI (`.github/workflows/ci.yml`, job `validate`) runs, in this order:

1. Commit policy (`.github/commit-policy.sh`), on same-repository pull requests other than Dependabot's: commit authors, committers and their linked accounts, commit messages, the branch name and the pull request title and body must not match the `COMMIT_POLICY_PATTERN` repository variable
2. `pnpm install --frozen-lockfile`
3. `pnpm audit --prod --audit-level high`
4. `pnpm lint` (Biome, repository files, release notes, and the architecture and WG authorisation rules in `apps/web/scripts/`)
5. `pnpm knip` (unused files, exports and dependencies; config in `knip.json`)
6. `pnpm --dir apps/web analytics:check`
7. Schema drift check: `db:generate` must not produce a new migration from the committed schema
8. `pnpm typecheck` (app, plus `tsconfig.e2e.json` for `e2e/`, `tests/*.test.ts` and Playwright configs)
9. `pnpm --filter @manawg/web test:unit`
10. `TZ=Pacific/Kiritimati pnpm --filter @manawg/web test:unit` (the same unit tests in UTC+14, so date code must not depend on the host time zone)
11. `pnpm build`
12. `pnpm --filter @manawg/web bundle:check`

Workflow `commit-policy.yml` runs the same script on `pull_request_target`, from `main` and without checking out the pull request: for pull requests from forks, which get no repository variables in `validate`, and again whenever a title or body is edited. GitHub blocks `pull_request_target` in public repositories by default and ends such runs as a startup failure, so the repository has an Actions policy (Settings, Actions, Policies) that allows this event for `commit-policy.yml` only. Without that policy the workflow never starts.

`validate` runs on every PR (drafts and docs-only PRs included) and every push to `main`. Job
`e2e-fixtures` (`test:e2e:fixtures`, Chromium) runs on every non-draft PR and every push to
`main`. Dependabot (`.github/dependabot.yml`) opens one grouped minor/patch PR per week
for npm and one for GitHub Actions, and a separate PR per major update. Docker base images and
Compose images get one PR per image, `apps/mobile` gets security updates only. Third-party actions
are pinned by commit SHA. Every job sets up Node, pnpm and the locked dependencies (and a
Playwright browser where needed) through the local action `.github/actions/setup`. Workflow `database.yml` runs the database suites from the table above
against a PostgreSQL service on every PR and every push to `main`. Workflow `webkit.yml` runs
`test:e2e:webkit` weekly and on demand.

Workflow `security.yml` runs Trivy over the lockfile, the Dockerfile and the tree (known
vulnerabilities, misconfigurations, secrets) on every PR, on `main` and weekly. On pull requests it
also runs a dependency review, which fails on a new or changed dependency with a high-severity
advisory or a licence outside the allow list. Workflow
`docker.yml` builds the self-hosting image and scans it with Trivy when a PR touches the image
inputs, and the release scan blocks the push of a vulnerable image. It also runs
`docker/portainer/check.sh`, which keeps the Portainer stack file in step with `compose.yaml`.

Run the same gates locally before you open a pull request.

## Releases

`main` stays releasable; a release is a version of it that reaches app.manawg.com and the Docker
image. Versions follow [Semantic Versioning](https://semver.org):

| Bump | When | Example |
| --- | --- | --- |
| Patch | Bug fixes only | `0.1.0` → `0.1.1` |
| Minor | New features, or a change that needs a manual step on self-hosted instances | `0.1.1` → `0.2.0` |

ManaWG stays below 1.0.0 while setup and data model still change. 1.0.0 marks the point where
only a major release may need a manual step.

Pull requests add their user-facing change under `## [Unreleased]` in `CHANGELOG.md`. To release:

1. Rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD`, add a new empty `## [Unreleased]` above
   it and the `[X.Y.Z]: …/releases/tag/vX.Y.Z` link at the end, and set `"version"` in the root
   `package.json`. `pnpm lint` runs `scripts/release-notes.mjs`, which checks both agree.
2. Merge that pull request, wait until CI on `main` is green, then run the **Release production**
   workflow with `RELEASE_PRODUCTION`.

The workflow refuses a version that is already released from another commit. After the Preview
gate, the production migration and the deployment, it creates the tag `vX.Y.Z` and the GitHub
release from the `CHANGELOG.md` section, and starts `docker.yml`, which pushes the image as
`X.Y.Z`, `X.Y`, `X` and `latest`.

### How the release workflow deploys

`release-production.yml` runs these stages for the `main` tip and stops at the first failure:

1. **Main CI**: the push run of `ci.yml` for the commit is green.
2. **Preview gate**, chosen by the repository variable `PREVIEW_GATE`
   (`selectPreviewGate` in `apps/web/scripts/release-workflow-gates.mjs`):
   - `on`, the *Vercel gate*: needs `VERCEL_PROJECT_NAME` and `VERCEL_TEAM_SLUG`. The workflow
     pushes the commit to `preview-main`, and the `deployment_status` run of `preview.yml` must
     pass `db-supabase-preview` and `e2e-preview`. When Vercel builds no Preview, the gate times
     out and the release stops before the migration.
   - `database`, the *database gate*, for production without Vercel: the `workflow_run` run of
     `preview.yml` that follows main CI must pass `db-supabase-preview`, the migration check
     against the Preview Supabase project. No end-to-end tests run against a deployed Preview.
   Only the newest Preview run for the commit decides, in its latest attempt
   (`previewGateVerdict`): while it is pending the workflow waits, even if an older run failed.
   Any other value stops the release. `migrate-production.yml` checks the handed-over run
   against the same gate before it touches production.
3. **Production migration**: `migrate-production.yml` applies the migrations with
   `DATABASE_MIGRATION_URL`.
4. **Deploy**: the workflow sends an empty `POST` to the deploy hook (`selectDeployHook`:
   `PRODUCTION_DEPLOY_HOOK`; with the Vercel gate `VERCEL_PRODUCTION_DEPLOY_HOOK` when that is
   unset; the database gate never falls back to Vercel) and waits up to 30 minutes
   until `PRODUCTION_APP_URL/api/health` reports `status` and `database` `ok` and `version` equal
   to the commit SHA. The release is tagged and published only after that.

Settings (repository variables unless noted):

| Name | Kind | Purpose |
| --- | --- | --- |
| `PRODUCTION_APP_URL` | variable | Base URL of the production app. Without it the workflow skips. |
| `PREVIEW_GATE` | variable | `on` (Vercel gate) or `database` (database gate); `preview.yml` only runs its jobs then. |
| `SUPABASE_PRODUCTION_PROJECT_HOST`, `SUPABASE_PREVIEW_PROJECT_HOST` | variables | Supabase projects for the migration and the Preview check. |
| `VERCEL_PROJECT_NAME`, `VERCEL_TEAM_SLUG` | variables | Needed for `PREVIEW_GATE=on`. |
| `PRODUCTION_DEPLOY_HOOK` | secret, environment `Production` | URL that deploys the `main` tip, for example a self-hosted endpoint. Required for `PREVIEW_GATE=database`; wins over `VERCEL_PRODUCTION_DEPLOY_HOOK`. |
| `VERCEL_PRODUCTION_DEPLOY_HOOK` | secret, environment `Production` | Vercel's production deploy hook, used only with `PREVIEW_GATE=on` when `PRODUCTION_DEPLOY_HOOK` is unset. |
| `DATABASE_MIGRATION_URL` | secret, environment `Production` | Production migration connection. |
| `SUPABASE_PREVIEW_DATABASE_MIGRATION_URL` | secret, environment `Preview` | Preview migration check connection. |

**Self-hosted production.** Set `PREVIEW_GATE` to `database` and `PRODUCTION_DEPLOY_HOOK` to
the host's deploy URL. The release checks both before it starts. The deploy hook only has to accept a `POST` and then build and run
the current `main` tip; the workflow sends no body and keeps no state about the host. The new
container must report the commit SHA as `version` in `/api/health`, which reads
`VERCEL_GIT_COMMIT_SHA`, so the deploy sets that variable to the full SHA it built. Keep the hook
URL secret, because anyone who has it can start a deployment. When the deploy fails or the new
version never turns healthy, the workflow fails before it tags, so roll back on the host and fix
the cause before the next dispatch.

With `PREVIEW_GATE=database` the release never calls Vercel: it pushes no `preview-main`, waits
for no Vercel deployment and posts only `PRODUCTION_DEPLOY_HOOK`. Keep it that way while
production is self-hosted. A Vercel production deployment would run the crons of
`apps/web/vercel.json` a second time against the same database, next to the self-hosted `cron`
service.

#### Releasing a self-hosted production

Before the dispatch:

1. `PREVIEW_GATE` is `database` (`gh variable list`) and the environment `Production` has
   `PRODUCTION_DEPLOY_HOOK` (`gh secret list --env Production`). A `POST` to the hook path with a
   wrong token must answer `404`; never test it with the real token, which deploys.
2. `PRODUCTION_APP_URL/api/health` answers `ok` and names the running SHA. Note it, and keep the
   image of that SHA on the host: it is the rollback target.
3. List the migrations the release applies:
   `git diff --name-only <running SHA> origin/main -- apps/web/drizzle`, and read each one.
4. Take a fresh database backup: run the **Database nightly** workflow by hand
   (`gh workflow run database-nightly.yml`) and wait for `backup-production` to pass. Its
   encrypted artifact is the restore point, taken before the migration. Restore it into a
   disposable database
   ([Restore the encrypted nightly backup](database-recovery.md#restore-the-encrypted-nightly-backup)):
   `db:check` from the running SHA must pass on it (it is the rollback state), and `db:migrate`
   from the main tip must apply the pending migrations on it (a rehearsal on production data).
5. The newest `workflow_run` run of `preview.yml` for the main tip passed `db-supabase-preview`,
   so the migrations already applied on the Preview database.

During the release, the workflow stops at the first failing stage. `db:migrate` applies all
pending migrations in one transaction, so a failed migration leaves production unchanged.

Rolling back:

- **The migration fails**: nothing changed, production keeps running the previous version. Fix
  the cause before the next dispatch.
- **Deploy fails or the new version never turns healthy** (the workflow fails before it tags),
  **or the new version damages data**: migrations only move forward, and an older version on an
  already migrated database is not supported ([Updating](self-hosting.md#updating)). Restore the
  backup from step 4 into a new Supabase project or database
  ([Into an initialized Supabase database](database-recovery.md#into-an-initialized-supabase-database)).
  It holds the schema from before the migration: do not run `db:migrate` from the new version
  on it. Check it with `db:check` from a checkout of the previous SHA, run the image of that SHA
  against it and switch over. Writes made after the backup are
  lost, so decide this quickly.
- **Nothing failed, but the release is wrong**: fix forward with a new version. A published tag
  is not moved.

After the release: `/api/health` reports `status` and `database` `ok` and `version` equal to
the tagged SHA, the GitHub release exists and `docker.yml` started for the tag.

## Cron jobs

Defined in `apps/web/vercel.json` (UTC schedules), which Vercel reads and the `cron` container of
the Docker stack follows (`scripts/selfhost/cron.mjs`). Every route requires
`Authorization: Bearer $CRON_SECRET` (`src/core/infra/cron-auth.ts`): without `CRON_SECRET` it
answers `503 cron_secret_missing`, with a wrong header `401`.

| Path | Schedule | Does |
| --- | --- | --- |
| `/api/cron/maintenance` | `45 4 * * *` | Purges expired `idempotency_responses`, finished image tombstones and old mail log rows, retries pending account deletions, deletes tombstoned private images from Supabase Storage, queues orphaned uploads for removal and mails the invitation reminder to WGs that are still alone. |
| `/api/cron/recurring-advance` | `10 0`, `10 8` and `10 16 * * *` | Turns due, unpaused recurring-expense templates into expenses, in the flats where it is day (max 500 per run, batches of 10) and advances them. |
| `/api/cron/chore-reminders` | `0 0`, `0 8` and `0 16 * * *` | Push reminders for assigned chores due today or yesterday, and once more a week after the due day, in the flats where it is day (8:00 to 16:00), the run after that for assignees whose quiet hours covered it, 12 h throttle per chore, max 500. |
| `/api/cron/event-reminders` | `0 1`, `0 9` and `0 17 * * *` | Push reminders for calendar events (including recurring occurrences) starting tomorrow, in the flats where it is day. |
| `/api/cron/monthly-statements` | `0 7 1-5 * *` | Mails the statement of the finished month. Day 1 sends; days 2–5 retry what failed or was deferred by the provider quota, and serve flats whose month was still running or had a fixed cost left to book. |

## Troubleshooting

| Symptom | Cause / check |
| --- | --- |
| `/api/health` returns 503 `degraded` | `missingRequiredCount > 0` or `database: unreachable`. Variable names are only in the boot log line `[env] MISSING REQUIRED: ...` (`src/instrumentation.ts`), never in the response. |
| API answers `503 rate_limiter_unavailable` | Limiter fails closed when `VERCEL_ENV=production` or `NODE_ENV=test` and Upstash is missing, when it fails on Preview, or when only one of the two Upstash variables is set (`src/core/rate-limit.ts`). Set `UPSTASH_REDIS_REST_URL` (https) and `UPSTASH_REDIS_REST_TOKEN`, or leave both unset on a standalone server, which then counts in memory. |
| Writes answer `403 cross_origin_blocked` | Middleware requires a same-origin `Origin` header on mutating requests to the matched API paths (`/api/wg`, `/api/account`, `/api/auth/*`, `/api/upload/*`, ...). |
| Writes and crons answer `503 migration_read_only` | `MIGRATION_READ_ONLY=true` is set (migration window). |
| Cron answers `503 cron_secret_missing` / `401` | `CRON_SECRET` unset / wrong bearer header. |
| Image upload or read answers `503 feature_disabled` | Storage variables missing, or the bucket is not private with an 8 MiB limit and exactly the allowed image MIME types (`src/core/infra/private-image-policy.ts`). |
| Fixture E2E hits the real app instead of fixtures | A fixture condition is missing (e.g. `VERCEL=1` or `POSTGRES_URL` exported in the shell). Use the `test:e2e:fixtures` script. |
| `db:migrate` rejects the URL | Not a Supabase session connection on port `5432`, port `6543`, missing `sslmode`, or extra query parameters. Other PostgreSQL servers need `MANAWG_SELF_HOSTED=true` and must have the `anon` and `authenticated` roles. |
