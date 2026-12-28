# Real-stack checks

These scripts test the app against real Supabase and a real PostgreSQL on your machine, instead of
fixtures: sign-in, mails, invitations, expenses, chores, chat, uploads, account deletion and session
refresh. Run them after a change to one of these, not on every commit.

[Set up](#set-up) · [Scripts](#scripts) · [Special setups](#special-setups) · [Addresses](#addresses)

## Set up

1. Run `supabase init` in a throwaway folder. Copy `supabase-config.toml` there as
   `supabase/config.toml`, and the templates from `supabase/templates/` to `tpl/`.
2. Start the stack:

   ```sh
   supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor
   ```

3. Apply the migrations in journal order with `psql -f`. `db:migrate` only accepts Supabase hosts.
4. Clear every variable from `apps/web/.env.local` or point it at the local stack, or the run reaches
   hosted services. Then build and start the app from `apps/web`. Without `VERCEL_ENV=development` the
   rate limiter blocks, because there is no Upstash:

   ```sh
   export VERCEL_ENV=development
   pnpm build && pnpm start --port 3140
   ```

5. Set `SUPABASE_SERVICE_ROLE_KEY` from `supabase status -o env`, and `CRON_SECRET` to the value the
   server runs with. Most scripts stop without them.
6. Run a script from `apps/web`, for example `node scripts/real-stack/api.mjs`.

## Scripts

Scripts that take screenshots save them in the folder named by `SHOTS_DIR`.

### Every module

| Script        | Checks                                                                                                            | Needs       |
| ------------- | ----------------------------------------------------------------------------------------------------------------- | ----------- |
| `api.mjs`     | Flat, invitations, expenses, chores and chat through the API, with access from outside the flat                   |             |
| `journey.mjs` | Registering with the code and returning to the invitation, in the browser                                         | `SHOTS_DIR` |
| `modules.mjs` | Every module through the API; also runs `modules-admin.mjs`                                                       |             |
| `ui.mjs`      | Every page in a phone viewport                                                                                    | `SHOTS_DIR` |
| `ui-edit.mjs` | Action sheets, editing, deleting, settings, dark mode                                                             | `SHOTS_DIR` |
| `fuzz.mjs`    | Broken bodies, foreign ids, IDOR and races on every write route; also runs `fuzz-access.mjs` and `fuzz-races.mjs` |             |
| `data.mjs`    | Import, export and the statement's month boundary; also runs `data-load.mjs`                                      |             |

`data.mjs` imports a Splitwise file (preview, commit, no double import), exports JSON and CSV, and checks
the Berlin month boundary of the statement. `data-load.mjs` then adds 400 expenses, 150 chat messages
and 60 shopping items, times the API and the pages, and opens "Mehr anzeigen" up to the full list.

`ui.mjs` and `ui-edit.mjs` also run with `BROWSER=webkit` and `DEVICE='iPhone SE'` or `'Pixel 7'`. The
WebKit console messages about `interactive-widget` and the `<style>` rejected by the CSP come from
the engine and from Playwright's screenshot, not from the app.

### Sign-in and sessions

| Script                  | Checks                                                                                                                                                                            | Needs                                                   |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `auth-flows.mjs`        | Sign-in with the mail code (a wrong one first), invitation by mail, receipt upload and who may read it, passwords set before the address is confirmed, the choose-a-password form | [Mail frequency](#mail-frequency) on the Docker stack   |
| `signup-flows.mjs`      | Registration with a new, wrong, reused and expired code, the same answer for an existing address, send frequency, an address someone else registered first                        | [Mail frequency](#mail-frequency)                       |
| `signup-disabled.mjs`   | A new and an existing address get the same answer                                                                                                                                 | Auth with `GOTRUE_DISABLE_SIGNUP=true`                  |
| `password-contract.mjs` | New passwords below and at the minimum, with emoji, against what the running GoTrue says                                                                                          | The Docker stack: `./docker/smoke.sh password-contract` |
| `session.mjs`           | Password sign-in, renewal of an expired access token, forgot password                                                                                                             |                                                         |
| `session-expiry.mjs`    | Refresh after expiry: API, five parallel requests with the old token, writes, tab switch, reload                                                                                  | [Short sessions](#short-sessions)                       |
| `stale-chunk.mjs`       | The shopping page after a deploy removed its chunks: no error screen, at most one reload, triggered by the error boundary                                                         |                                                         |

What `auth-flows.mjs` expects in detail:

- **Invitation:** an entry in `mail_log`; an invalid address answers 400.
- **Receipt:** member and flatmate can read it. A stranger gets 401 `not_a_member`, a signed-out
  visitor 401, a broken key 400, a foreign image on an expense 400, and a deleted one 404.
- **Password set before confirming:** the address is registered directly at Supabase, then confirmed
  by its owner through sign-up or a code request. The old password must fail, a single sign-up lands
  on the choose-a-password page, and accounts created as confirmed keep their password.
- **Choose-a-password form:** four emoji stay in the form, a mocked `weak_password` answer shows the
  translated message, and 8 code points with emoji are saved and accepted by GoTrue.

### Mails and push

| Script               | Checks                                                                                                                                                     | Needs                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `statement-mail.mjs` | The monthly statement (cron with `force=1`) for an expense of the previous month: amount owed and link in Mailpit, one-click unsubscribe, a tampered token |                                                   |
| `push.mjs`           | Web Push in installed Google Chrome through the real FCM: test notification, a noticeboard post, a chore due today, a meeting tomorrow                     | `VAPID_*` set at build time                       |
| `burst.mjs`          | 36 shopping items in one minute without a 429                                                                                                              | [Production rate limits](#production-rate-limits) |

A single failed `push.mjs` run is no app bug: FCM sometimes answers 410 for several seconds after a
subscription is created, or delivers to headless Chrome late. The server log tells the two apart.

## Special setups

### Mail frequency

Start Auth with `GOTRUE_SMTP_MAX_FREQUENCY=1s`; otherwise the second mail to the same address is not
sent. To check that wrong codes run into the verify limit, also start Auth with
`GOTRUE_RATE_LIMIT_VERIFY=40` and run `signup-flows.mjs` with `REAL_STACK_VERIFY_LIMIT=1`.

### Short sessions

Set `jwt_expiry = 120` in the throwaway `supabase/config.toml` and pass `JWT_EXPIRY=120`. Anything
below the 90 s margin of auth-js refreshes on every request and looks like a sign-out.

### Production rate limits

With `VERCEL_ENV=development` the limiter is open. To run with real limits:

1. Start a Redis that speaks the Upstash protocol:

   ```sh
   docker run -d --name srh-redis redis:7-alpine
   docker run -d --name srh -p 8079:80 --link srh-redis:redis \
     -e SRH_MODE=env -e SRH_TOKEN=local-token \
     -e SRH_CONNECTION_STRING=redis://redis:6379 hiett/serverless-redis-http
   ```

2. Put a small TLS proxy with a self-signed certificate in front of it; the env check requires https.
3. Stop the app, then build and start it again from `apps/web`, here with the proxy on port 8443:

   ```sh
   export UPSTASH_REDIS_REST_URL=https://localhost:8443 UPSTASH_REDIS_REST_TOKEN=local-token
   export VERCEL_ENV=preview NODE_TLS_REJECT_UNAUTHORIZED=0
   pnpm build && pnpm start --port 3140
   ```

`burst.mjs`, `ui.mjs`, `ui-edit.mjs` and `journey.mjs` must pass in this mode without a 429.

## Addresses

`env.mjs` holds the defaults of `supabase start`. Override them for another stack:

| Variable                     | Default                                                                     |
| ---------------------------- | --------------------------------------------------------------------------- |
| `REAL_STACK_APP_URL`         | `http://localhost:3140`                                                     |
| `REAL_STACK_SUPABASE_URL`    | `http://127.0.0.1:54321`                                                    |
| `REAL_STACK_MAILPIT_URL`     | `http://127.0.0.1:54324`                                                    |
| `REAL_STACK_DATABASE_URL`    | `postgresql://postgres:postgres@127.0.0.1:54322/postgres`                   |
| `REAL_STACK_PUBLISHABLE_KEY` | the default key of `supabase start`; on the Docker stack use its `ANON_KEY` |
