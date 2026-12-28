<p align="center">
  <a href="https://manawg.com/en">
    <img src="docs/screenshots/cover.webp" alt="ManaWG: life in a shared flat, sorted. Three phone screens show the expenses, the home page and the cleaning rota.">
  </a>
</p>

<h1 align="center">ManaWG</h1>

<p align="center">
  The free, open-source app for shared flats: split expenses, share the cleaning,<br>
  keep one shopping list, plan dates and chat. An alternative to Splitwise that you can host yourself.
</p>

<p align="center">
  <a href="https://manawg.com/en/demo"><strong>Try the demo</strong></a> ·
  <a href="https://app.manawg.com"><strong>Open the app</strong></a> ·
  <a href="#self-hosting"><strong>Self-host</strong></a> ·
  <a href="docs/README.md">Docs</a> ·
  <a href="https://github.com/Abuarchiv/manawg/discussions">Discussions</a>
</p>

<p align="center"><strong>English</strong> · <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://github.com/Abuarchiv/manawg/actions/workflows/ci.yml"><img src="https://github.com/Abuarchiv/manawg/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/Abuarchiv/manawg/releases/latest"><img src="https://img.shields.io/github/v/release/Abuarchiv/manawg?label=release" alt="Latest release"></a>
  <a href="https://github.com/Abuarchiv/manawg/pkgs/container/manawg"><img src="https://img.shields.io/badge/docker-ghcr.io%2Fabuarchiv%2Fmanawg-2496ED?logo=docker&logoColor=white" alt="Docker image"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="License: Apache-2.0"></a>
</p>

Many flats juggle a bill splitter, a chore list and a group chat. ManaWG puts them in one app for up
to 20 flatmates. It runs in the browser and installs on iPhone and Android from there; for Android
there is also an [app to download](https://manawg.com/en/android). The *WG* in the name is short for
*Wohngemeinschaft*, German for shared flat.

- **Free:** no ads, no tracking cookies, no paid tier.
- **Yours to run:** one Docker Compose file, on a small server or a Raspberry Pi.
- **Works offline:** new expenses, shopping items and finished chores are sent later, without
  duplicates.
- **Easy to leave:** export everything except photos as JSON, or single areas as CSV.

## Features

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/features-dark.webp">
  <img src="docs/screenshots/features-light.webp" alt="Nine phone screens: Home with your next chore, Money with balances and settle-up suggestions, the plan with the cleaning rota, the shopping list, household supplies, the flat calendar, the noticeboard, the chat and the fixed costs.">
</picture>

**Money**
- Split evenly, by shares (for example by room size) or by exact amount.
- See your balance and settle up with as few transfers as possible.
- Let rent, internet and other fixed costs repeat.
- Get a monthly statement by mail, with a PDF attached.

**Cleaning rota**
- The person with the lightest workload is next, and nobody gets the same chore twice in a row.
- Flatmates who are away are skipped.
- A chore can keep its weekday and carry a note on what counts as done.

**Everything else**
- One shopping list, and supplies that go on it when they run low.
- A calendar with repeating dates, reminders and an iCal feed for your phone.
- A noticeboard with comments, and a chat with replies and @mentions.
- Push notifications, light and dark mode, and nine languages: English, German, Spanish, French,
  Italian, Dutch, Polish, Portuguese and Turkish.

The app shows amounts in euros. Trips, offices and landlords are out of scope.

## Self-hosting

You need Docker with Compose v2, `git`, `openssl` and about 500 MB of memory.

```sh
git clone https://github.com/Abuarchiv/manawg.git && cd manawg
./docker/setup.sh        # writes .env with fresh secrets
docker compose up -d
```

1. Open [localhost](http://localhost) and sign up with your name and email address.
2. Read the 8-digit code in the built-in mail catcher at [localhost:8025](http://localhost:8025).

Both addresses work only on the computer that runs Docker. For a server that your flatmates can reach,
you need a [domain and a mail account](docs/self-hosting.md#public-instance-with-a-domain).

To update, take a backup, then pull the new image. If you pinned `MANAWG_VERSION` in `.env`, raise
it first.

```sh
./docker/backup.sh
docker compose pull && docker compose up -d
```

Database migrations run on start and cannot be undone. The [changelog](CHANGELOG.md) says when a
release needs a manual step, such as a new `compose.yaml`.

The [self-hosting guide](docs/self-hosting.md) covers a public domain with HTTPS, real mail, Google
sign-in, backups, Portainer, and a setup on Vercel and Supabase without Docker.

## Compared with Splitwise and Spliit

ManaWG is built for one flat. Splitwise and Spliit are built for any group of people. If you only
want to split a trip and nobody wants an account, Spliit fits better.

| | ManaWG | Splitwise | Spliit |
| --- | --- | --- | --- |
| Expenses, balances, settling up | Yes | Yes | Yes |
| Cleaning rota, shopping list, calendar, chat | Yes | No | No |
| Account | One per flatmate | Required | Not needed, a link is enough |
| Self-hosting | Yes | No | Yes |
| License | Apache-2.0 | Proprietary | MIT |
| Price | Free | Free, with a paid Pro tier | Free, funded by donations |
| CSV import from other apps | Splitwise, Splid, Tricount, Settle Up | Not listed | Not yet, listed as possible |
| Currencies | EUR in the app; CHF, USD, GBP through the API | 100+ | Set per group |
| Languages | 9 | 7+ | 24 |
| Apps | Web app (PWA), Android as a download | iPhone, Android, web | Web app (PWA), iPhone |

<sub>As of 8 November 2026, from the public pages of [Splitwise](https://www.splitwise.com),
[Splitwise Pro](https://www.splitwise.com/pro), [Spliit](https://spliit.app) and the
[Spliit README](https://github.com/spliit-app/spliit#readme). "No" and "Not listed" mean that the
project does not name the feature there. Spot a mistake? Please
[open an issue](https://github.com/Abuarchiv/manawg/issues/new/choose).</sub>

### Bring your expenses along

Export a CSV from Splitwise, Splid or Settle Up and import it: *Money*, the **⋯** menu, *Import expenses*.
ManaWG matches the names to your flatmates, skips rows it already has, and can undo a whole import.

- **Tricount** removed its export in version 8 (2024). A file from an earlier version still works;
  save an Excel export as CSV first.
- **Screenshots** work too. The text is read in your browser, so the image never leaves your device.

## Connect an AI assistant

With the [ManaWG MCP server](https://github.com/Abuarchiv/manawg-mcp), Claude, ChatGPT and other
assistants can add an expense, check the rota or fill the shopping list for you. You sign in once in
the browser and can disconnect the assistant under *Settings → Access*.

## Development

You need Node.js 24. This starts the app with sample flats in memory, without a database or an
account:

```sh
corepack enable          # Node 25 and later: npm install -g corepack first
pnpm install
pnpm --filter @manawg/web dev:fixtures
```

Open [localhost:3000/wg/MTE8PZAT](http://localhost:3000/wg/MTE8PZAT). Signing in and saving
need a real backend, see [Development](docs/development.md#local-setup). In
[GitHub Codespaces](https://codespaces.new/Abuarchiv/manawg), everything is installed and only the
last command is left.

| Part | Built with |
| --- | --- |
| Web app (`apps/web`) | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Native app (`apps/mobile`), Android as a download, not in the stores yet | Expo, React Native |
| Data | PostgreSQL with Drizzle ORM |
| Sign-in and files | Supabase Auth and Storage |
| Tests | Node test runner, Playwright, a real PostgreSQL |

[Architecture](docs/architecture.md) explains how it fits together. [Development](docs/development.md)
lists every command, test and check.

## Contributing

Bug reports, fixes, translations and documentation are welcome.

- **Code:** read [CONTRIBUTING.md](CONTRIBUTING.md) first, and open an issue before you build a
  feature. If any [good first issues](https://github.com/Abuarchiv/manawg/labels/good%20first%20issue)
  are open, start there.
- **Ideas:** open a [feature request](https://github.com/Abuarchiv/manawg/issues/new/choose).
- **Questions:** ask in [Discussions](https://github.com/Abuarchiv/manawg/discussions).
- **Security problems:** report them privately, see [SECURITY.md](SECURITY.md).

ManaWG is pre-1.0. The hosted app at [app.manawg.com](https://app.manawg.com) runs the code in this
repository. The website lives in
[manawg-landing](https://github.com/Abuarchiv/manawg-landing). If ManaWG helps your flat, a star
helps others find it.

## License

[Apache License 2.0](LICENSE). Third-party components are listed in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). The licence does not cover the name ManaWG or its
logo.
