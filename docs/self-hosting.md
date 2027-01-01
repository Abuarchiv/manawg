# Self-hosting ManaWG

Most households do not need this: [app.manawg.com](https://app.manawg.com) is free and needs no
setup. Self-host when you want the data on a machine you control.

There are two ways:

- **[Docker](#docker)** (recommended): one `compose.yaml` runs the app, PostgreSQL, sign-in and
  image storage on any machine with Docker, from a laptop to a small server. No external accounts
  apart from an SMTP provider for a public instance. If you manage your Docker host with
  [Portainer](https://www.portainer.io), use the [Portainer stack](#portainer) instead of a shell.
- **[Vercel and Supabase](#vercel-and-supabase)**: the app on Vercel with a Supabase project, on
  the free tiers of both services.

## Docker

### Quick start

You need Docker with Compose v2 (Docker Desktop, OrbStack or Docker Engine on Linux), `git` and
`openssl`. The running instance uses about 500 MB of memory; building the app image needs about
3 GB once.

```sh
git clone https://github.com/Abuarchiv/manawg.git
cd manawg
./docker/setup.sh
docker compose up -d
```

`setup.sh` creates `.env` from [`.env.example`](../.env.example) with fresh secrets. The first
start downloads the database, sign-in and storage images, gets the app image and sets up the
database. Then open [http://localhost](http://localhost) and create an account. Every mail,
including the sign-in codes, lands in Mailpit at [http://localhost:8025](http://localhost:8025).

`docker compose ps -a` lists the services; `setup` has exited with code 0 and the others are
running. If port 80 is taken, set `HTTP_PORT=8080` and `APP_URL=http://localhost:8080` in `.env`
and run `docker compose up -d` again. Mailpit uses port 8025; if that is taken, set `MAILPIT_PORT`
to a free port and open Mailpit there.

Compose pulls `ghcr.io/abuarchiv/manawg:<MANAWG_VERSION>` when that tag exists, `latest` by
default. Otherwise it builds the image from your checkout, which takes about ten minutes; the
message that it cannot pull the image is harmless then. To get only bug-fix releases, set
`MANAWG_VERSION` to a minor tag such as `0.3` (see [Updating](#updating)).

To check the whole instance, run `./docker/smoke.sh`. It needs `curl` and `jq` on the host and the
default Mailpit setup. It signs up a test account, creates a WG, uploads a picture, calls the
scheduled jobs and backs up and restores the data. It leaves the test data and a backup in
`backups/` behind, so run it on a local instance, not on one people use.

Before you change the GoTrue image in `compose.yaml`, also run `./docker/smoke.sh password-contract`
from a checkout with `pnpm install` and `pnpm --filter @manawg/web exec playwright install chromium`.
It types new passwords below and at the minimum, with emoji, into the reset form in Chromium and
fails when the form and the running GoTrue judge their length differently.

### What runs

| Service | Image | Does |
| --- | --- | --- |
| `app` | `ghcr.io/abuarchiv/manawg` | The Next.js app |
| `db` | `supabase/postgres` | PostgreSQL with the roles that Auth and Storage expect |
| `auth` | `supabase/gotrue` | Accounts, sign-in codes, mail confirmation, Google sign-in |
| `storage` | `supabase/storage-api` | Private receipt and announcement images, kept on a volume |
| `gateway` | `caddy` | The only published port: the app plus the few Auth and Storage routes a browser needs, HTTPS for a domain |
| `setup` | app image | Runs on every start, then exits: migrations, database role, storage bucket, mail templates. All steps are idempotent |
| `cron` | app image | Calls the scheduled jobs from `apps/web/vercel.json` (UTC) |
| `mailpit` | `axllent/mailpit` | Catches all mail locally (profile `mailpit`) |

Data lives in the volumes `db-data` (database) and `storage-data` (images). `docker compose down`
keeps them; `docker compose down -v` deletes them.

`POSTGRES_PASSWORD` is fixed in the `db-data` volume when the database is first created. If `.env`
is lost or regenerated, the services fail with `password authentication failed`. On a throwaway
instance, `docker compose down -v` and a new start fix that. On an instance with data, restore the
old `.env`, or set the new password on the roles `postgres`, `supabase_auth_admin` and
`supabase_storage_admin` (see [Rotate secrets](#rotate-secrets)).

### Public instance with a domain

1. A server with Docker, a DNS record for your domain pointing at it, and TCP ports 80 and 443
   open (UDP 443 optional, for HTTP/3).
2. Create the configuration for the domain:

   ```sh
   ./docker/setup.sh wg.example.com
   ```

   This sets `APP_URL=https://wg.example.com`, `SITE_ADDRESS=wg.example.com` and turns Mailpit
   off. Caddy fetches a Let's Encrypt certificate on the first start. If `.env` already exists,
   `setup.sh` changes nothing and lists the keys to edit yourself: `APP_URL`, `SITE_ADDRESS`,
   `COMPOSE_PROFILES`, `SMTP_HOST`, `SMTP_PORT` and `SMTP_ADMIN_EMAIL`.
   Changing `APP_URL` later is safe: the setup step rewrites the stored receipt photo links to the
   new address on the next start.
3. Fill in the SMTP account in `.env` (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) and use
   a sender address in `SMTP_ADMIN_EMAIL` that your provider accepts. Any SMTP provider works,
   many have a free tier that is enough for a household. Sign-in needs mail, so this is required:
   `docker compose up` stops while `SMTP_HOST` is empty. Put values that contain `$` or `#` in
   single quotes.
4. Set `LEGAL_URL` and `SUPPORT_EMAIL` (see [Legal pages and support](#legal-pages-and-support)).
5. Start it:

   ```sh
   docker compose up -d
   ```

Every address except `localhost` needs HTTPS, either a domain with Let's Encrypt as above or a
reverse proxy that terminates TLS. Password reset, the service worker and installing the app
require a secure context. `SITE_ADDRESS=:80` is for `http://localhost` and for use behind such a
proxy; it is not a way to serve a LAN address.

Registration is open to anyone who can reach the URL. The rate limits and mail confirmation
limit abuse; registration cannot be switched off, because invited members create their own
accounts. For a household-only instance, restrict access at the proxy (VPN, IP allowlist, basic
auth).

Passwords from known breaches are refused at registration and password change, both by the app
and by Supabase Auth (`GOTRUE_PASSWORD_HIBP_ENABLED`). The check sends only the first five
characters of the password's SHA-1 to the Have I Been Pwned range API and lets the password
through when that service cannot be reached.

Behind your own reverse proxy instead, keep `SITE_ADDRESS=:80`, set `HTTP_PORT` to a local port
and `TRUSTED_PROXIES` to the proxy's address (`private_ranges` covers proxies on the same host or
network), and let the proxy pass on `Host`, `X-Forwarded-Proto` and `X-Forwarded-For`. `APP_URL`
is always the address people open. [Reverse proxy examples](#reverse-proxy-examples) shows nginx
and Traefik.

- `TRUSTED_PROXIES` must list the proxy. Otherwise the gateway ignores the client address the
  proxy sends and the app's rate limits, such as the sign-in limit, are shared by all visitors.
- Caddy does not listen on 443 with `SITE_ADDRESS=:80`, but the host port is still reserved. If
  another service owns 443, set `HTTPS_PORT` to a free port.
- With `HTTP_BIND=127.0.0.1:` (keep the trailing colon) the gateway is reachable from this host
  only, so nobody can bypass the proxy. Leave it at the default when the proxy runs in another container or on another host.

### Reverse proxy examples

Both examples let the proxy own ports 80 and 443 and the certificate; the gateway then listens
on a local port only. They were tested with ManaWG 0.2.0 on Docker 29.8 (OrbStack on macOS), with
nginx 1.30.6 (`nginx:stable-alpine`, in a container on the host network, reaching the gateway at
`127.0.0.1:8080`) and Traefik 3.6.25 (`traefik:v3.6`), with a self-signed certificate for
`wg.example.com`. In both, `./docker/smoke.sh` passed through the proxy (sign-up
with the confirmation link, a WG, a signed image upload, the scheduled jobs, backup and restore),
and so did sign-up and the 8-digit code in a browser, which kept its sign-in cookies as `Secure`.
nginx ran as a container, not as a package on a Linux host, and no Let's Encrypt resolver was
tried; those parts follow the configuration below but were not run.

What ManaWG needs from any proxy:

- `Host` as the visitor sent it and `X-Forwarded-Proto: https`. Without either, sign-in, sign-up
  and every other write is refused with `403 {"error":"cross_origin_blocked"}`.
- `X-Forwarded-For` with the client address, and the proxy listed in `TRUSTED_PROXIES`. Without
  them all visitors share one rate limit.
- Request bodies up to 8 MiB. Receipt photos go from the browser to `/storage/v1/object/upload/sign/`
  through the proxy.
- Room for large response headers. The page behind a confirmation link sets the sign-in cookies,
  and its headers measured about 4.7 KB; nginx's default buffer is one memory page, 4 KB here.
- No `Upgrade` headers: the app opens no WebSocket connections.

Both examples use these values in `.env` (then `docker compose up -d`). `HTTP_BIND=127.0.0.1:`
keeps the gateway off the network, so nobody can skip the proxy. The gateway publishes both its
HTTP and its HTTPS port even when it serves HTTP only, so `HTTP_PORT` and `HTTPS_PORT` must both
be free ports other than 80 and 443, which belong to the proxy. `TRUSTED_PROXIES` depends on the
proxy and is given below.

```sh
APP_URL=https://wg.example.com
SITE_ADDRESS=:80
HTTP_PORT=8080
HTTPS_PORT=8443
HTTP_BIND=127.0.0.1:
```

#### nginx

Set `TRUSTED_PROXIES=private_ranges` in `.env`. For nginx on the host, in a file such as
`/etc/nginx/conf.d/wg.example.com.conf`:

```nginx
server {
    listen 80;
    server_name wg.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name wg.example.com;

    ssl_certificate     /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    # Receipt photos are up to 8 MiB; the default is 1 MB.
    client_max_body_size 10m;
    # The sign-in cookies make some response headers larger than the default buffer.
    proxy_buffer_size 16k;
    proxy_buffers 4 16k;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Run `nginx -t` and reload. If nginx runs as a container, attach it to the Compose network of the
stack (`docker network ls` shows it as `manawg_default`, or `<COMPOSE_PROJECT_NAME>_default` if
you set that variable) and use `proxy_pass http://gateway:80;`; that was tested as well.

#### Traefik

This setup has Traefik discover the gateway by its labels, so the Traefik container and the
gateway share a Docker network with a fixed address range that `TRUSTED_PROXIES` can name:

```sh
docker network create --subnet 172.30.0.0/24 proxy
```

Set `TRUSTED_PROXIES=172.30.0.0/24` in `.env`. Next to `compose.yaml`, create
`compose.override.yaml`, which Compose reads on its own:

```yaml
services:
  gateway:
    networks: [default, proxy]
    labels:
      traefik.enable: "true"
      traefik.docker.network: proxy
      traefik.http.routers.manawg.rule: Host(`wg.example.com`)
      traefik.http.routers.manawg.entrypoints: websecure
      traefik.http.routers.manawg.tls: "true"
      traefik.http.services.manawg.loadbalancer.server.port: "80"

networks:
  proxy:
    external: true
```

Traefik, as its own Compose project:

```yaml
services:
  traefik:
    image: traefik:v3.6
    restart: unless-stopped
    command:
      - --providers.docker=true
      - --providers.docker.exposedbydefault=false
      - --entrypoints.web.address=:80
      - --entrypoints.websecure.address=:443
      - --entrypoints.web.http.redirections.entrypoint.to=websecure
      - --entrypoints.web.http.redirections.entrypoint.scheme=https
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    networks: [proxy]

networks:
  proxy:
    external: true
```

Traefik sends `Host`, `X-Forwarded-Proto` and `X-Forwarded-For` by default and puts no limit on
request bodies. The certificate is up to your Traefik: add a certificate resolver
(`traefik.http.routers.manawg.tls.certresolver`) or a certificate file. The test used a file.

#### Check it

```sh
curl -i https://wg.example.com/api/health
```

The answer is `200` with `"status":"ok"`. Then check that the sign-in limit sees each visitor
separately. Sign-in allows 20 attempts per client address in five minutes. From one machine, send
21 wrong sign-ins:

```sh
for i in $(seq 21); do
  curl -s -o /dev/null -w '%{http_code}\n' -X POST https://wg.example.com/api/auth/sign-in \
    -H 'Origin: https://wg.example.com' -H 'Content-Type: application/json' \
    -d '{"email":"nobody@example.com","password":"wrong-password"}'
done | sort | uniq -c
```

Expect `20 400` and `1 429`. The same loop from a second machine on another network gives
`20 400` again and no `429`. If it is `429` at once, the proxy is not in `TRUSTED_PROXIES` or does
not send `X-Forwarded-For`. The counter is in the app's memory: wait five minutes or run
`docker compose restart app` before you repeat the check.

`TRUSTED_PROXIES=private_ranges` skips every client with a private address, so visitors on your
LAN or VPN would share one limit. If they matter, list only the proxy's address instead.

### Configuration

Every setting is in `.env`, described in [`.env.example`](../.env.example). After a change, run
`docker compose up -d`; `docker compose restart` does not read `.env` again.

| Setting | Required | Effect |
| --- | --- | --- |
| `APP_URL`, `SITE_ADDRESS` | yes | Address of the instance and what the gateway serves |
| `SMTP_*` | yes | Outgoing mail for sign-in codes, invitations and statements; `SMTP_ADMIN_EMAIL` is the sender address and `SMTP_SENDER_NAME` its display name |
| Secrets (`POSTGRES_PASSWORD` … `CRON_SECRET`) | yes | Created by `setup.sh`. `ANON_KEY` and `SERVICE_ROLE_KEY` are signed with `JWT_SECRET`; change all three together |
| `LEGAL_URL`, `SUPPORT_EMAIL` | for public instances | Your legal pages and the address for error reports, see [Legal pages and support](#legal-pages-and-support) |
| `MANAWG_VERSION` | no | Image tag to run: `latest` (default), a version such as `0.3.1`, or a minor tag such as `0.3` for the bug-fix releases of that minor. Compose pulls it when it exists and builds from the checkout otherwise |
| `MANAWG_IMAGE` | no | Image repository, default `ghcr.io/abuarchiv/manawg`; for a fork or a private registry |
| `STORAGE_BUCKET` | no | Name of the image storage bucket, default `private-images`. Do not change it after the first start |
| `GOOGLE_ENABLED`, `GOOGLE_CLIENT_ID`, `GOOGLE_SECRET` | no | Google sign-in with your own OAuth client; redirect URI `<APP_URL>/auth/v1/callback`. Off by default, and the app then shows no Google buttons |
| `VAPID_*` | no | Push notifications, see below |
| `APPLE_APP_ID`, `ANDROID_CERT_SHA256`, `APNS_*`, `FCM_SERVICE_ACCOUNT` | no | Invitation links and push for your own build of the native apps, see [Native apps](#native-apps) |

Optional features stay off without their settings, and the app keeps working:

- **Push notifications:** the public VAPID key is built into the browser code, so the published
  image has push turned off. Generate keys with `npx web-push generate-vapid-keys`, set
  `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (`mailto:you@example.com`), then
  build your own image with `docker compose up -d --build`.
- **Rate limiting** runs in the app's memory. That is enough for one app container; Upstash Redis
  is not needed.
- **Error reporting and product analytics** (Sentry, PostHog) are off. To turn on Sentry, build your own image with `--build-arg NEXT_PUBLIC_SENTRY_DSN=…` and `--build-arg SENTRY_RELEASE=<commit>`. For readable stack traces add `SENTRY_ORG`, `SENTRY_PROJECT` and the build secret `--secret id=sentry_auth_token,env=SENTRY_AUTH_TOKEN`, which uploads source maps without storing the token in the image.

`/api/health` reports what is off under `degradedFeatures`; `docker compose logs app` shows the
boot lines starting with `[env]`.

### Updating

ManaWG has numbered releases. [CHANGELOG.md](../CHANGELOG.md) and the
[releases page](https://github.com/Abuarchiv/manawg/releases) list what changed in each one, and
say when a self-hosted instance needs a manual step. Versions follow
[Semantic Versioning](https://semver.org). Until 1.0.0, a release such as 0.1.1 only fixes bugs,
and a release such as 0.2.0 adds features and may need a manual step, which its notes explain. Watch the repository with *Custom → Releases* to get a mail for each one.

Take a backup first (`./docker/backup.sh`). Then, with the published image, check out the release tag, so
that `compose.yaml` and `docker/Caddyfile` match the release, set `MANAWG_VERSION` in `.env` to the
new version, or to a minor tag such as `0.5` to follow that minor's bug-fix releases, and run:

```sh
git fetch --tags && git checkout v<version>   # for example v0.5.1
docker compose pull && docker compose up -d
```

If Compose builds the image from your checkout, check out the release tag and rebuild:

```sh
git fetch --tags && git checkout v<version>   # for example v0.5.1
docker compose up -d --build
```

Once the new version works, run `docker image prune -f` to remove the old images, and optionally
`docker builder prune` to clear the build cache. Neither touches the volumes.

The `setup` service applies new migrations before the new app version starts. Migrations only move
forward and are never reversed. To go back, set `MANAWG_VERSION` to the old version (or check out
the old tag and run `docker compose build`), then restore the backup you took before updating with
`./docker/restore.sh`. Starting an older version against an already migrated database is not
supported.

Container logs are rotated (three files of 10 MB per container), so they do not fill the disk.

### Rotate secrets

- `MEMBER_SESSION_SECRET`: copy the old value to `MEMBER_SESSION_SECRET_PREVIOUS`, put a new one
  in `MEMBER_SESSION_SECRET` and run `docker compose up -d`. Calendar feed URLs and unsubscribe
  links signed with the old secret keep working; remove the old value later.
- `JWT_SECRET`: empty `JWT_SECRET`, `ANON_KEY` and `SERVICE_ROLE_KEY` in `.env`, run
  `./docker/setup.sh` to create new ones, then `docker compose up -d`. All sessions end and
  members sign in again.
- `MANAWG_APP_DB_PASSWORD`: put a new value in `.env` and run `docker compose up -d`; the `setup`
  service sets it on the role.
- `POSTGRES_PASSWORD`: change the password in the database first, then in `.env`, then run
  `docker compose up -d`.

  ```sh
  docker compose exec db psql -U supabase_admin -d postgres \
    -c "ALTER USER postgres WITH PASSWORD '<new password>'" \
    -c "ALTER USER supabase_auth_admin WITH PASSWORD '<new password>'" \
    -c "ALTER USER supabase_storage_admin WITH PASSWORD '<new password>'"
  ```

  Use letters and digits only (`openssl rand -hex 24`), so the quoting stays simple.

### Backup and restore

```sh
./docker/backup.sh                                         # backups/manawg-<UTC time>.tar.gz
./docker/restore.sh backups/manawg-20261028-031500.tar.gz  # replaces this instance's data
```

The archive holds the database (app, accounts, storage metadata) and all images. Restore works on
a fresh machine too, after copying your old `.env` (a new `.env` invalidates existing calendar
feed and unsubscribe links). Scheduling, encryption and checking a restore are
in [backup and restore](database-recovery.md#docker).

### Portainer

The [Docker stack](#what-runs) also runs as a Portainer stack. `docker/portainer/compose.yaml`
is the same stack as `compose.yaml` with three changes that Portainer needs:

- It has no bind mounts and no build. The gateway config and the database init script are inline,
  and the stack only pulls images. Portainer clones a repository stack into its own data
  directory, where relative host paths such as `./docker/Caddyfile` do not resolve.
- You do not run `./docker/setup.sh`. A one-shot `keys` service signs `ANON_KEY` and
  `SERVICE_ROLE_KEY` from `JWT_SECRET` when the stack starts, and derives `MANAWG_APP_DB_PASSWORD`,
  `MEMBER_SESSION_SECRET` and `CRON_SECRET` from it. The result is the same on every start. You
  can still set any of the three yourself (letters and digits, 16 or more).
- Settings come from the stack's environment variables, not from a `.env` file.

It needs a Docker host with Compose 2.23.1 or newer (inline `configs`) and Portainer on a
standalone Docker environment. It was tested with Portainer CE 2.45.3.

**From the template.** In Portainer open *Settings* and enter this address as the *URL* under
*App templates*:

```text
https://raw.githubusercontent.com/Abuarchiv/manawg/main/portainer-template.json
```

Then pick ManaWG under *App Templates* and fill in the form. The template is a single stack
template that points at `docker/portainer/compose.yaml` in this repository.

**Without the template.** *Stacks → Add stack → Repository*, repository URL
`https://github.com/Abuarchiv/manawg`, compose path `docker/portainer/compose.yaml`. Or paste that
file into *Web editor*. Add the environment variables below.

| Variable | Required | Value |
| --- | --- | --- |
| `APP_URL`, `SITE_ADDRESS` | yes | As in [Configuration](#configuration): the address people open, and `:80` or the bare domain |
| `POSTGRES_PASSWORD` | yes | Letters and digits, 16 or more, e.g. from `openssl rand -hex 24`. Fixed when the database is first created |
| `JWT_SECRET` | yes | 32 or more characters, e.g. from `openssl rand -hex 32`. The API keys are signed with it |
| `SMTP_HOST`, `SMTP_ADMIN_EMAIL` | yes | As in [Public instance with a domain](#public-instance-with-a-domain), step 3 |
| `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | no | Port, default 587, and the account, if your SMTP server needs one |
| `HTTP_PORT`, `HTTPS_PORT` | no | Host ports, default 80 and 443; change them when Portainer or another service uses them |
| `COMPOSE_PROFILES` | no | `mailpit` starts the local mail catch-all; then set `SMTP_HOST=mailpit` and `SMTP_PORT=1025` |
| everything else in [Configuration](#configuration) | no | `LEGAL_URL`, `SUPPORT_EMAIL`, `MANAWG_VERSION`, `GOOGLE_*` and so on, with the same meaning |

Deploy the stack and open `APP_URL`. The first start takes a few minutes while the images are
pulled; `setup` and `keys` exit with code 0 and the other services keep running.

Things that differ from the shell setup:

- **Secrets live in the stack.** Portainer stores the environment variables with the stack, and
  everyone who may edit the stack can read them. `POSTGRES_PASSWORD` must stay as it was at the
  first start, or the services fail with `password authentication failed`
  ([What runs](#what-runs)). To rotate `JWT_SECRET`, change it in the stack and redeploy; all
  sessions end and the derived secrets change with it, so calendar feed and unsubscribe links
  signed before stop working. Set `MEMBER_SESSION_SECRET` yourself to keep them.
- **Updating.** Set `MANAWG_VERSION` in the stack to the new version (or leave `latest`), then
  *Update the stack* with *Re-pull images*. The published image is always pulled, never built.
  Read [Updating](#updating) first and back up before.
- **Backup and restore.** `./docker/backup.sh` and `./docker/restore.sh` expect a checkout with
  `compose.yaml`. On the Docker host, replace `<stack>` with the stack name:

  ```sh
  docker exec <stack>-db-1 pg_dump -U supabase_admin -d postgres -Fc \
    --schema=public --schema=auth --schema=storage --schema=drizzle >database.dump
  docker exec <stack>-storage-1 tar -cf - -C /var/lib/storage . >storage.tar
  ```

  Keep both files together and somewhere else; they hold personal data. To restore on a fresh
  stack, see the steps in `docker/restore.sh`, which uses the same commands in reverse.
- **Removing the stack.** Deleting it in Portainer keeps the volumes. Tick *Remove associated
  volumes* only to delete the data.

## Vercel and Supabase

Everything fits into the free tiers of the services involved. Vercel's Hobby plan is for non-commercial use, and Supabase pauses free projects after a
period of inactivity (resume them in the dashboard). Budget about an hour for the first setup.

### What you need

| Service | Used for | Required |
| --- | --- | --- |
| [Supabase](https://supabase.com) | PostgreSQL, Auth, image storage | yes |
| [Vercel](https://vercel.com) | Hosting and cron jobs | yes |
| [Upstash Redis](https://upstash.com) | Rate limiting; API routes fail closed on Vercel without it; while it is down the app counts in memory | yes |
| An SMTP provider, e.g. [Resend](https://resend.com) | Sign-in codes and confirmation mails from Supabase Auth, mails sent by the app | yes |
| Web Push keys, Sentry | Push notifications, error reporting | no |

Locally you need Node 24, pnpm 9 (`corepack enable`) and `openssl`.

### 1. Get the code

Fork the repository on GitHub (so Vercel can deploy it and you can pull updates), then clone your
fork and install:

```sh
git clone https://github.com/<you>/manawg.git
cd manawg
pnpm install
```

### 2. Create the Supabase project

1. Create a project in the region closest to your users.
2. From **Project Settings**, note the project URL (**Data API**) and, under **API Keys**, the
   publishable key and a secret key.
3. From **Connect**, note two connection strings:
   - the **transaction pooler** (port `6543`) for the running app,
   - the **session pooler** (port `5432`) for migrations. The direct connection
     (`db.<ref>.supabase.co:5432`) works too, but only over IPv6 unless you add Supabase's IPv4
     add-on.

#### Runtime database role

The app should not connect as `postgres`. Create a role that can read and write rows but cannot
change the schema. In the Supabase **SQL Editor**, before running migrations:

```sql
create role manawg_app login bypassrls password '<long random password>';
```

Migration `0034_app_role_grants` grants this role access to every table, including future ones.
The app's runtime URL then uses this role on the transaction pooler:

```text
postgresql://manawg_app.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require
```

`bypassrls` is intentional: the server enforces WG membership on every request, and row level
security is a second line of defense that blocks direct access through the Supabase Data API.

### 3. Apply the migrations

```sh
export DATABASE_MIGRATION_URL='postgresql://postgres.<ref>:<db-password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require'
pnpm --filter @manawg/web db:migrate
pnpm --filter @manawg/web db:check
```

The migrator only accepts Supabase session connections on port `5432` and does not read `.env`
files. `db:check` verifies the schema, the migration ledger and the row level security setup.

### 4. Configure Supabase Auth

In **Authentication → URL Configuration**:

- **Site URL**: your app URL, e.g. `https://wg.example.com`.
- **Redirect URLs**: add `https://wg.example.com/auth/callback`.

In **Authentication → SMTP Settings**, enable custom SMTP. Supabase's built-in mail service only
delivers to members of your Supabase team and is rate limited, so real users would never receive
their sign-in code.

Then push the ManaWG mail templates. This step is required: it also sets the sign-in code length
to 8 digits, which the sign-in and registration forms expect, and the confirmation mail must carry
the code. Run it again after an update that changes a template. Create a personal access token under
[supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens):

```sh
SUPABASE_ACCESS_TOKEN=<token> node scripts/supabase-auth-templates.mjs \
  --ref <project-ref> \
  --app-url https://wg.example.com \
  --legal-url https://example.com \
  --apply
```

Run it once without `--apply` to see what would change. `--app-url` and `--legal-url` are
required; `--legal-url` is the site with your legal pages (see
[Legal pages and support](#legal-pages-and-support)).

The mail bodies and subjects pick one of the nine app languages from the account's `locale` in the
user metadata. Accounts without one get German.

**Leaked passwords:** the app rejects passwords from known breaches on registration and password
change (`/api/auth/sign-up`, `/api/auth/password`) through the Have I Been Pwned range API; only
the first five characters of the password's SHA-1 leave the server. On a Pro plan or higher, also
turn on **Authentication → Attack Protection → Prevent use of leaked passwords**, so Supabase
applies the same check to clients that call `/auth/v1` directly. On the Free plan Supabase refuses
that setting, and the security advisor keeps showing the `auth_leaked_password_protection`
warning; the app-side check is the protection there. The Docker stack enables the Supabase Auth
check itself (`GOTRUE_PASSWORD_HIBP_ENABLED`).

**Google sign-in (optional):** enable the Google provider under **Authentication → Providers**
with your own OAuth client. The redirect URI to register at Google is shown there. Without it, set
`GOOGLE_SIGN_IN=false` so the app hides its Google buttons.

### 5. Image storage

Create a Supabase Storage bucket that is **private**, has a file size limit of exactly **8 MiB**
and allows exactly `image/jpeg`, `image/png`, `image/webp`, `image/heic` and `image/heif`. The app
checks this configuration and disables uploads if it differs. Put its name into
`SUPABASE_STORAGE_BUCKET`.

### 6. Deploy on Vercel

`apps/web/vercel.json` turns off automatic deployments of `main`. Adapt two settings in your fork
first:

- Delete the `git` block (`"deploymentEnabled": { "main": false }`). Otherwise Vercel does not
  deploy pushes to `main`, and you would have to run `vercel deploy --prod` for every update.
- Set `regions` to the Vercel region next to your Supabase project (`fra1` is Frankfurt).

Then:

1. **Add New → Project**, import your fork and set **Root Directory** to `apps/web`. Framework,
   install and build commands come from `apps/web/vercel.json`.
2. Add the environment variables below for **Production**.
3. Deploy.

Every entry under `crons` in `vercel.json` runs at most once a day, which the Hobby plan allows. The
reminders are listed three times, so that they reach every time zone by day.

#### Environment variables

Required:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Your app URL, e.g. `https://wg.example.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret key. Server-only; needed for account deletion and Supabase Storage |
| `POSTGRES_URL` | Runtime URL with the `manawg_app` role on port `6543` |
| `MEMBER_SESSION_SECRET` | `openssl rand -hex 32`; signs calendar feeds and unsubscribe links |
| `MEMBER_SESSION_SECRET_PREVIOUS` | Optional. The old value while you rotate `MEMBER_SESSION_SECRET`; links signed with it stay valid. Remove it afterwards |
| `CRON_SECRET` | `openssl rand -hex 32`; Vercel sends it to the cron routes |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | From your Upstash Redis database |
| `SUPABASE_STORAGE_BUCKET` | See [Image storage](#5-image-storage) |

Mail sent by the app itself (invitations, monthly statements, reminders, a final overview when someone moves out):

| Variable | Value |
| --- | --- |
| `RESEND_API_KEY` | Resend API key |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | An SMTP account instead of Resend; the same account as in Supabase Auth works. If `SMTP_HOST` is set, it wins over `RESEND_API_KEY`. `SMTP_PORT` defaults to `587` |
| `STATEMENT_EMAIL_FROM` | Sender, e.g. `ManaWG <noreply@example.com>`. With Resend, a domain verified in your account; with SMTP, an address your provider accepts |

Without SMTP or a usable Resend configuration and sender address, email invitations are hidden and `/api/health` reports `email` as degraded. Invitation links can still be shared.

Optional:

| Variable | Effect when set |
| --- | --- |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push notifications (`npx web-push generate-vapid-keys`; subject `mailto:you@example.com`) |
| `NEXT_PUBLIC_SENTRY_DSN` | Error reporting to your Sentry project |
| `GOOGLE_SIGN_IN` | `false` hides the Google buttons. Set it when you did not enable the Google provider (see [step 4](#4-configure-supabase-auth)); unset, they are shown |
| `NEXT_PUBLIC_LEGAL_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL` | See [Legal pages and support](#legal-pages-and-support) |
| `NEXT_PUBLIC_MCP_URL` | See [AI agents](#ai-agents) |
| `APPLE_APP_ID`, `ANDROID_CERT_SHA256`, `APNS_*`, `FCM_SERVICE_ACCOUNT` | See [Native apps](#native-apps) |

Leave `NEXT_PUBLIC_POSTHOG_*` empty: product analytics stays off.
Every variable is described in [`apps/web/.env.example`](../apps/web/.env.example).

### 7. Check the deployment

- `https://wg.example.com/api/health` answers `200` with `"status":"ok"`.
- The function log has no line starting with `[env] MISSING REQUIRED`. Such a line names what is
  missing; `[env] DEGRADED` names optional features that are off.
- Create an account with your e-mail address, enter the 8-digit code, create a WG and invite a
  second address.

### Updating on Vercel

```sh
git remote add upstream https://github.com/Abuarchiv/manawg.git   # once
git pull upstream main
pnpm install
pnpm --filter @manawg/web db:migrate   # with DATABASE_MIGRATION_URL exported
git push
```

Apply migrations before the new version goes live; the push to your fork deploys it. Keep your
own `vercel.json` changes if the pull reports a conflict there. A change that needs a manual step
says so in its pull request.

### Backups on Supabase

The Supabase free plan has no automatic backups. Take your own, see
[backup and restore](database-recovery.md#vercel-and-supabase).

## AI agents

People can connect Claude, ChatGPT or another MCP client to their account through the
[ManaWG MCP server](https://github.com/Abuarchiv/manawg-mcp). The agent signs in with OAuth: the
browser opens the app's sign-in and the consent page `/oauth/consent`, and the agent then sends
the user's access token as `Authorization: Bearer`. The app accepts it on the `/api/wg` routes
only, never on account, auth or upload routes, and never for deleting a whole WG.

To offer it on a Vercel deployment:

1. In the Supabase dashboard, open Authentication → OAuth Server, enable it, set the
   authorization path to `/oauth/consent` and allow dynamic client registration.
2. Deploy the MCP server in OAuth mode, see
   [Hosted with OAuth](https://github.com/Abuarchiv/manawg-mcp/blob/main/docs/self-hosting.md#hosted-with-oauth).
3. Set `NEXT_PUBLIC_MCP_URL` to its endpoint, for example `https://mcp.example.com/mcp`, and
   redeploy. Settings → Access then shows the address and the connected agents, who can be
   disconnected there.

The Docker setup does not include the MCP server; `NEXT_PUBLIC_MCP_URL` stays empty there.

## Native apps

`apps/mobile` is the source of the iPhone and Android app ([development](development.md#native-app)).
An app always belongs to the one instance it was built for, so everything here concerns your own
signed build. Without it, leave the variables empty: nothing changes for the web app.

**Invitation links that open the app.** Set `APPLE_APP_ID` to `<TeamID>.com.manawg.app` and
`ANDROID_CERT_SHA256` to the SHA-256 fingerprint of the certificate that signs the installed app
(several separated by commas). The app container reads both at start and serves
`/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json`; without the variables
both answer 404. A proxy in front must pass these paths on without a redirect. Apple fetches the file
through its own cache, so set it before you install a build that uses it. Only `/invite/…` belongs to
the app; sign-in links always return to the browser.

**Push notifications.** The server sends straight to Apple and Google, without a service in between.
Each platform works on its own, needs no image build and is off while its variables are empty. The
Android app has to be built with `GOOGLE_SERVICES_JSON` of the same Firebase project
([development](development.md#native-app)):

| Variable | Value |
| --- | --- |
| `APNS_PRIVATE_KEY`, `APNS_KEY_ID`, `APNS_TEAM_ID` | iPhone: an APNs key from the Apple developer account. The key is the `.p8` file as one line of base64 (`base64 < AuthKey_XXXX.p8 \| tr -d '\n'`) |
| `APNS_HOST` | Only for development builds from Xcode: `api.sandbox.push.apple.com` |
| `FCM_SERVICE_ACCOUNT` | Android: the JSON key of a service account in your Firebase project, as one line of base64. The role "Firebase Cloud Messaging API Admin" is enough |

Phones get news about chores, shopping, expenses and new flatmates. Chat, pinboard and calendar are
added on apps new enough to have those screens; supplies are not sent there, because the app has no
screen for them. A half-filled APNs setup shows up as `native-push` under `degradedFeatures` in
`/api/health`.

## Time zone

Day and month boundaries, chore due dates, recurring entries, reminders and quiet hours follow the
time zone of the flat, whatever zone the server runs in. It is taken from the device that creates the
flat, and the admin can change it in the settings. Flats from before this setting stay on
Europe/Berlin. The week begins on the day usual in the country of the flat, which is told by its
currency and, for Europe, by its time zone. See the
[architecture notes](architecture.md#decisions-on-trust-retention-and-exposure).

## Legal pages and support

These apply to both ways. In Docker the settings are `LEGAL_URL` and `SUPPORT_EMAIL`.

- `NEXT_PUBLIC_LEGAL_URL` is the site with your `/impressum`, `/datenschutz` and `/agb`. If it is
  unset, the instance shows no legal links and no consent links, in the app and in mails. Set it
  before anyone else uses the instance: if you offer it to people outside your own household, you
  need your own imprint and privacy policy. Every instance other than the official one
  (`app.manawg.com`) is treated as self-hosted and does not announce itself to search engines as
  the official app; this does not depend on `LEGAL_URL`.
- The "About ManaWG" ("Über ManaWG") link points to manawg.com, the project's site. The links to
  its product and guide pages appear only on the official instance.
- `NEXT_PUBLIC_SUPPORT_EMAIL` receives the "Report a problem by email" ("Fehler per E-Mail
  melden") reports, and the reports members send about a flatmate or an entry
  (`POST /api/wg/<code>/reports`): those are mailed with the reported text and are not stored. In
  Docker an empty `SUPPORT_EMAIL` falls back to `SMTP_ADMIN_EMAIL`. On Vercel an unset value hides
  the report links, and a content report answers `503 report_unavailable`.

## Troubleshooting

For the Docker setup. On Vercel, start with [Check the deployment](#7-check-the-deployment).

| Symptom | What to do |
| --- | --- |
| `setup` exited with an error | `docker compose logs setup` shows the step that failed |
| The build stops with exit code 137 | The machine ran out of memory. Add swap, or build on a larger machine |
| No certificate for the domain | Check that the DNS record points at the server and TCP ports 80 and 443 are reachable, then read `docker compose logs gateway` |
| No sign-in code arrives | `docker compose logs auth` shows the SMTP error. Check the `SMTP_*` settings and the sender in `SMTP_ADMIN_EMAIL`; locally, look in Mailpit |
| The invite step offers no email invitation, and `/api/health` lists `email` under `degradedFeatures` | The app has no usable mail setup. Docker: set `SMTP_*` and the sender `SMTP_ADMIN_EMAIL` in `.env`, then run `docker compose up -d`. Elsewhere: set `SMTP_*` or `RESEND_API_KEY` with `STATEMENT_EMAIL_FROM`, then redeploy. Invitation links can still be shared meanwhile |
| Reminders or welcome mails never arrive | `docker compose logs app` shows `[mail] ... reason:` lines with the failure (for example `smtp_EAUTH`). The rows in `mail_log` with status `failed` carry the same text in `error` |
| Push notifications are not delivered | Look for `web push failed status:403` or `status:401` in `docker compose logs app`, then check the VAPID keys and `VAPID_SUBJECT`. `apns push failed` and `fcm push failed` concern the [native apps](#native-apps) |
| A port is already in use | Set `HTTP_PORT` (see [Quick start](#quick-start)), `MAILPIT_PORT` for Mailpit, or `HTTPS_PORT` (see [Public instance with a domain](#public-instance-with-a-domain)) |
| `password authentication failed` | `.env` does not match the database volume, see [What runs](#what-runs) |
| Behind a proxy, sign-in or sign-up answers `403 cross_origin_blocked`, or everyone is rate limited at once | The proxy must send `Host`, `X-Forwarded-Proto` and `X-Forwarded-For` and be listed in `TRUSTED_PROXIES`, see [Reverse proxy examples](#reverse-proxy-examples) |
| nginx answers `502` after a confirmation link, or `413` on an image upload | `upstream sent too big header` in the nginx error log means `proxy_buffer_size` is too small; `413` means `client_max_body_size` is, see [nginx](#nginx) |

## Getting help

Questions go to [Discussions](https://github.com/Abuarchiv/manawg/discussions), bugs to an
[issue](https://github.com/Abuarchiv/manawg/issues/new/choose) with the boot log lines
starting with `[env]`. For a Docker instance, add the output of `docker compose ps -a` and the logs
of the failing service (`docker compose logs <service>`). Remove secrets, connection strings and
keys first, and never post them.
