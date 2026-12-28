<p align="center">
  <a href="https://manawg.com">
    <img src="docs/screenshots/cover-de.webp" alt="ManaWG: WG-Leben, geregelt. Drei Handy-Bildschirme zeigen die Ausgaben, die Startseite und den Putzplan.">
  </a>
</p>

<h1 align="center">ManaWG</h1>

<p align="center">
  Die kostenlose Open-Source-App für WGs: Ausgaben teilen, Putzen aufteilen,<br>
  eine Einkaufsliste führen, Termine planen und chatten. Eine Alternative zu Splitwise, die ihr selbst hosten könnt.
</p>

<p align="center">
  <a href="https://manawg.com/demo"><strong>Demo ausprobieren</strong></a> ·
  <a href="https://app.manawg.com"><strong>App öffnen</strong></a> ·
  <a href="#selbst-hosten"><strong>Selbst hosten</strong></a> ·
  <a href="docs/README.md">Doku</a> ·
  <a href="https://github.com/Abuarchiv/manawg/discussions">Discussions</a>
</p>

<p align="center"><a href="README.md">English</a> · <strong>Deutsch</strong></p>

<p align="center">
  <a href="https://github.com/Abuarchiv/manawg/actions/workflows/ci.yml"><img src="https://github.com/Abuarchiv/manawg/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/Abuarchiv/manawg/releases/latest"><img src="https://img.shields.io/github/v/release/Abuarchiv/manawg?label=release" alt="Aktuelles Release"></a>
  <a href="https://github.com/Abuarchiv/manawg/pkgs/container/manawg"><img src="https://img.shields.io/badge/docker-ghcr.io%2Fabuarchiv%2Fmanawg-2496ED?logo=docker&logoColor=white" alt="Docker-Image"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue.svg" alt="Lizenz: Apache-2.0"></a>
</p>

Eine App für bis zu 20 Mitbewohner statt Abrechnungs-App, Putzliste und Gruppenchat. Sie läuft im
Browser und lässt sich von dort auf iPhone und Android installieren. Für Android gibt es auch eine
[APK](https://manawg.com/android).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/features-de-dark.webp">
  <img src="docs/screenshots/features-de-light.webp" alt="Neun Handy-Bildschirme: Startseite mit deiner nächsten Aufgabe, Geld mit Salden und Ausgleichsvorschlägen, Plan mit dem Putzplan, Einkaufsliste, Vorräte, WG-Kalender, Pinnwand, Chat und Fixkosten.">
</picture>

- **Geld:** gleichmäßig, nach Anteilen oder nach Betrag teilen, Fixkosten wiederholen, mit wenigen
  Überweisungen ausgleichen.
- **Putzplan:** Wer am wenigsten zu tun hat, ist dran. Wer weg ist, wird übersprungen.
- **Einkauf und Vorräte:** eine Liste für alle. Was knapp wird, landet darauf.
- **Kalender, Pinnwand, Chat:** mit Erinnerungen und iCal-Feed.
- **Offline:** Neue Ausgaben, Einkäufe und erledigte Aufgaben werden später übertragen.
- **Kostenlos:** keine Werbung, keine Tracking-Cookies, kein Abo. Export als JSON oder CSV.

Neun Sprachen. Jede WG rechnet in einer von rund 150 Währungen; umgerechnet wird nichts.

## Selbst hosten

Du brauchst Docker mit Compose v2, `git`, `openssl` und etwa 500 MB Arbeitsspeicher.

```sh
git clone https://github.com/Abuarchiv/manawg.git && cd manawg
./docker/setup.sh        # schreibt .env mit frischen Secrets
docker compose up -d
```

Öffne [localhost](http://localhost) und registriere dich. Der Code kommt im eingebauten Mail-Fänger
unter [localhost:8025](http://localhost:8025) an.

Die [Anleitung](docs/self-hosting.md) (Englisch) erklärt
[Domain und echten Mailversand](docs/self-hosting.md#public-instance-with-a-domain),
[Updates](docs/self-hosting.md#updating), Backups und den Betrieb auf Vercel mit Supabase.

## Im Vergleich mit Splitwise und Spliit

| | ManaWG | Splitwise | Spliit |
| --- | --- | --- | --- |
| Gemacht für | Eine WG | Beliebige Gruppen | Beliebige Gruppen |
| Ausgaben und Ausgleich | Ja | Ja | Ja |
| Putzplan, Einkaufsliste, Kalender, Chat | Ja | Nein | Nein |
| Konto | Eines pro Person | Nötig | Nicht nötig |
| Selbst hosten | Ja | Nein | Ja |
| Preis | Kostenlos | Kostenlos, Pro-Tarif kostet | Kostenlos |
| Währungen | Eine pro WG, rund 150 | 100+ | Pro Gruppe einstellbar |

<sub>Nach den öffentlichen Seiten der Projekte, 8. November 2026. „Nein“ heißt, dass die Funktion dort
nicht genannt wird. [Fehler melden](https://github.com/Abuarchiv/manawg/issues/new/choose).</sub>

**Umsteigen?** ManaWG importiert CSV-Dateien aus Splitwise, Splid und Settle Up sowie aus Tricount vor
Version 8: *Geld*, **⋯**, *Ausgaben importieren*.

## KI-Assistenten

Claude, ChatGPT und andere können über den
[ManaWG-MCP-Server](https://github.com/Abuarchiv/manawg-mcp) Ausgaben eintragen oder die Einkaufsliste
füllen.

## Entwicklung

Du brauchst Node.js 24. So läuft die App mit Beispieldaten, ohne Datenbank und ohne Konto:

```sh
corepack enable          # ab Node 25 vorher: npm install -g corepack
pnpm install
pnpm --filter @manawg/web dev:fixtures
```

Öffne [localhost:3000/wg/MTE8PZAT](http://localhost:3000/wg/MTE8PZAT) oder starte in
[GitHub Codespaces](https://codespaces.new/Abuarchiv/manawg).

Next.js, React, TypeScript, PostgreSQL und Supabase; Expo für die native App. Mehr in
[Development](docs/development.md) und [Architecture](docs/architecture.md) (Englisch).

## Mitmachen

Lies [CONTRIBUTING.md](CONTRIBUTING.md) und eröffne ein Issue, bevor du ein Feature baust. Fragen
gehören in die [Discussions](https://github.com/Abuarchiv/manawg/discussions), Sicherheitsprobleme
meldest du [vertraulich](SECURITY.md).

## Lizenz

[Apache-2.0](LICENSE). Sie gilt nicht für den Namen ManaWG und das Logo.
[Hinweise zu Drittkomponenten](THIRD-PARTY-NOTICES.md).
