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

One app for up to 20 flatmates, instead of a bill splitter, a chore list and a group chat. It runs in
the browser and installs on iPhone and Android from there. For Android there is also an
[APK](https://manawg.com/en/android).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/features-dark.webp">
  <img src="docs/screenshots/features-light.webp" alt="Nine phone screens: Home with your next chore, Money with balances and settle-up suggestions, the plan with the cleaning rota, the shopping list, household supplies, the flat calendar, the noticeboard, the chat and the fixed costs.">
</picture>

- **Money:** split evenly, by shares or by amount, repeat fixed costs, settle up with few transfers.
- **Cleaning rota:** whoever has the least to do is next. Anyone who is away is skipped.
- **Shopping and supplies:** one list for everyone. What runs low goes on it.
- **Calendar, noticeboard, chat:** with reminders and an iCal feed.
- **Offline:** new expenses, shopping items and finished chores are sent later.
- **Free:** no ads, no tracking cookies, no paid tier. Export as JSON or CSV.

Nine languages. Each flat keeps its books in one of about 150 currencies; nothing is converted.

## Self-hosting

You need Docker with Compose v2, `git`, `openssl` and about 500 MB of memory.

```sh
git clone https://github.com/Abuarchiv/manawg.git && cd manawg
./docker/setup.sh        # writes .env with fresh secrets
docker compose up -d
```

Open [localhost](http://localhost) and sign up. The code arrives in the built-in mail catcher at
[localhost:8025](http://localhost:8025).

The [self-hosting guide](docs/self-hosting.md) covers
[a domain and real mail](docs/self-hosting.md#public-instance-with-a-domain),
[updates](docs/self-hosting.md#updating), backups, and Vercel with Supabase.

## Compared with Splitwise and Spliit

| | ManaWG | Splitwise | Spliit |
| --- | --- | --- | --- |
| Made for | One flat | Any group | Any group |
| Expenses and settling up | Yes | Yes | Yes |
| Cleaning rota, shopping list, calendar, chat | Yes | No | No |
| Account | One per flatmate | Required | Not needed |
| Self-hosting | Yes | No | Yes |
| Price | Free | Free, paid Pro tier | Free |
| Currencies | One per flat, about 150 | 100+ | Set per group |

<sub>From the projects' public pages, 8 November 2026. "No" means the feature is not named there.
[Report a mistake](https://github.com/Abuarchiv/manawg/issues/new/choose).</sub>

**Switching?** ManaWG imports CSV files from Splitwise, Splid and Settle Up, and from Tricount before
version 8: *Money*, **⋯**, *Import expenses*.

## AI assistants

Claude, ChatGPT and others can add expenses or fill the shopping list through the
[ManaWG MCP server](https://github.com/Abuarchiv/manawg-mcp).

## Development

You need Node.js 24. This runs the app with sample data, without a database or an account:

```sh
corepack enable          # Node 25 and later: npm install -g corepack first
pnpm install
pnpm --filter @manawg/web dev:fixtures
```

Open [localhost:3000/wg/MTE8PZAT](http://localhost:3000/wg/MTE8PZAT), or start in
[GitHub Codespaces](https://codespaces.new/Abuarchiv/manawg).

Next.js, React, TypeScript, PostgreSQL and Supabase; Expo for the native app. More in
[Development](docs/development.md) and [Architecture](docs/architecture.md).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), and open an issue before you build a feature. Questions go to
[Discussions](https://github.com/Abuarchiv/manawg/discussions), security problems
[in private](SECURITY.md).

## License

[Apache-2.0](LICENSE). It does not cover the name ManaWG or its logo.
[Third-party notices](THIRD-PARTY-NOTICES.md).
