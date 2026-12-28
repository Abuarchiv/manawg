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

In vielen WGs laufen Abrechnungs-App, Putzliste und Gruppenchat nebeneinander. ManaWG vereint sie
in einer App für bis zu 20 Personen. Sie läuft im Browser und lässt sich von dort auf iPhone und
Android installieren; für Android gibt es auch eine [App zum Herunterladen](https://manawg.com/android).

- **Kostenlos:** keine Werbung, keine Tracking-Cookies, kein Bezahl-Abo.
- **Selbst betreibbar:** eine Docker-Compose-Datei, für die ein kleiner Server oder ein Raspberry
  Pi genügt.
- **Funktioniert offline:** Neue Ausgaben, Einkäufe und erledigte Aufgaben werden später übertragen,
  ohne Duplikate.
- **Kein Lock-in:** Ihr könnt alles außer Fotos als JSON exportieren, einzelne Bereiche als CSV.

## Funktionen

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/features-de-dark.webp">
  <img src="docs/screenshots/features-de-light.webp" alt="Neun Handy-Bildschirme: Startseite mit deiner nächsten Aufgabe, Geld mit Salden und Ausgleichsvorschlägen, Plan mit dem Putzplan, Einkaufsliste, Vorräte, WG-Kalender, Pinnwand, Chat und Fixkosten.">
</picture>

**Geld**
- Gleichmäßig, nach Anteilen (zum Beispiel nach Zimmergröße) oder nach genauem Betrag teilen.
- Den eigenen Saldo sehen und mit möglichst wenigen Überweisungen ausgleichen.
- Miete, Internet und andere Fixkosten als wiederkehrende Kosten anlegen.
- Jeden Monat eine Abrechnung per Mail bekommen, mit PDF im Anhang.

**Putzplan**
- Wer am wenigsten zu tun hat, ist als Nächstes dran, und niemand bekommt dieselbe Aufgabe zweimal
  hintereinander.
- Wer verreist ist, wird übersprungen.
- Eine Aufgabe kann an ihrem Wochentag bleiben, und eine Notiz kann festhalten, wann sie als
  erledigt gilt.

**Alles andere**
- Eine Einkaufsliste und Vorräte, die von selbst darauf landen, sobald sie knapp werden.
- Ein Kalender mit wiederkehrenden Terminen, Erinnerungen und iCal-Feed für das Handy.
- Eine Pinnwand mit Kommentaren und ein Chat mit Antworten und @Erwähnungen.
- Push-Benachrichtigungen, heller und dunkler Modus und neun Sprachen: Deutsch, Englisch, Spanisch,
  Französisch, Italienisch, Niederländisch, Polnisch, Portugiesisch und Türkisch.

Die App zeigt Beträge in Euro. Für Reisen, Büros und Vermieter ist sie nicht gedacht.

## Selbst hosten

Du brauchst Docker mit Compose v2, `git`, `openssl` und etwa 500 MB Arbeitsspeicher.

```sh
git clone https://github.com/Abuarchiv/manawg.git && cd manawg
./docker/setup.sh        # schreibt .env mit frischen Secrets
docker compose up -d
```

1. Öffne [localhost](http://localhost) und registriere dich mit Name und E-Mail-Adresse.
2. Lies den 8-stelligen Code im eingebauten Mail-Fänger unter [localhost:8025](http://localhost:8025).

Beide Adressen funktionieren nur auf dem Rechner, auf dem Docker läuft. Für einen Server, den deine
Mitbewohner erreichen, brauchst du eine
[Domain und ein Mailkonto](docs/self-hosting.md#public-instance-with-a-domain).

Zum Aktualisieren machst du ein Backup und holst dann das neue Image. Hast du `MANAWG_VERSION` in
`.env` festgelegt, erhöhe sie vorher.

```sh
./docker/backup.sh
docker compose pull && docker compose up -d
```

Datenbank-Migrationen laufen beim Start und lassen sich nicht zurücknehmen. Das
[Changelog](CHANGELOG.md) sagt, wann ein Release einen Handgriff braucht, etwa
eine neue `compose.yaml`.

Die [Anleitung zum Selbst-Hosten](docs/self-hosting.md) (Englisch) erklärt eine eigene Domain mit
HTTPS, echten Mailversand, Google-Anmeldung, Backups, Portainer und den Betrieb auf Vercel und
Supabase ohne Docker.

## Im Vergleich mit Splitwise und Spliit

ManaWG ist für eine WG gebaut, Splitwise und Spliit für beliebige Gruppen. Wenn ihr nur eine Reise
abrechnen wollt und niemand ein Konto anlegen soll, passt Spliit besser.

| | ManaWG | Splitwise | Spliit |
| --- | --- | --- | --- |
| Ausgaben, Salden, Ausgleich | Ja | Ja | Ja |
| Putzplan, Einkaufsliste, Kalender, Chat | Ja | Nein | Nein |
| Konto | Eines pro Person | Nötig | Nicht nötig, ein Link genügt |
| Selbst hosten | Ja | Nein | Ja |
| Lizenz | Apache-2.0 | Proprietär | MIT |
| Preis | Kostenlos | Kostenlos, mit bezahltem Pro-Tarif | Kostenlos, durch Spenden finanziert |
| CSV-Import aus anderen Apps | Splitwise, Splid, Tricount, Settle Up | Nicht aufgeführt | Noch nicht, als mögliche Funktion genannt |
| Währungen | EUR in der App; CHF, USD, GBP über die API | 100+ | Pro Gruppe einstellbar |
| Sprachen | 9 | 7+ | 24 |
| Apps | Web-App (PWA), Android als Download | iPhone, Android, Web | Web-App (PWA), iPhone |

<sub>Stand 8. November 2026, nach den öffentlichen Seiten von [Splitwise](https://www.splitwise.com),
[Splitwise Pro](https://www.splitwise.com/pro), [Spliit](https://spliit.app) und der
[Spliit-README](https://github.com/spliit-app/spliit#readme). „Nein“ und „Nicht aufgeführt“ heißen,
dass das Projekt die Funktion dort nicht nennt. Fehler entdeckt? Dann
[eröffne bitte ein Issue](https://github.com/Abuarchiv/manawg/issues/new/choose).</sub>

### Ausgaben mitnehmen

Exportiere eine CSV-Datei aus Splitwise, Splid oder Settle Up und importiere sie: *Geld*,
das Menü **⋯**, *Ausgaben importieren*. ManaWG ordnet die Namen deinen Mitbewohnern zu, überspringt Zeilen, die es schon gibt,
und kann einen ganzen Import rückgängig machen.

- **Tricount** hat den Export mit Version 8 (2024) entfernt. Eine Datei aus einer früheren Version
  funktioniert weiter; speichere einen Excel-Export vorher als CSV.
- **Screenshots** gehen auch. Der Text wird in deinem Browser gelesen, das Bild verlässt dein Gerät
  also nicht.

## KI-Assistenten verbinden

Mit dem [ManaWG-MCP-Server](https://github.com/Abuarchiv/manawg-mcp) können Claude, ChatGPT und andere
Assistenten für dich eine Ausgabe eintragen, in den Putzplan sehen oder die Einkaufsliste füllen. Du
meldest dich einmal im Browser an und kannst den Assistenten unter *Einstellungen → Zugang* wieder
trennen.

## Entwicklung

Du brauchst Node.js 24. So startet die App mit Beispiel-WGs aus dem Speicher, ohne Datenbank und ohne
Konto:

```sh
corepack enable          # ab Node 25 vorher: npm install -g corepack
pnpm install
pnpm --filter @manawg/web dev:fixtures
```

Öffne [localhost:3000/wg/MTE8PZAT](http://localhost:3000/wg/MTE8PZAT). Zum Anmelden und
Speichern brauchst du ein echtes Backend, siehe [Entwicklung](docs/development.md#local-setup). In
[GitHub Codespaces](https://codespaces.new/Abuarchiv/manawg) ist alles installiert, dort fehlt nur der
letzte Befehl.

| Teil | Gebaut mit |
| --- | --- |
| Web-App (`apps/web`) | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Native App (`apps/mobile`), Android als Download, noch nicht in den Stores | Expo, React Native |
| Daten | PostgreSQL mit Drizzle ORM |
| Anmeldung und Dateien | Supabase Auth und Storage |
| Tests | Node-Test-Runner, Playwright, ein echtes PostgreSQL |

[Architektur](docs/architecture.md) erklärt den Aufbau, [Entwicklung](docs/development.md) nennt alle
Befehle, Tests und Prüfungen (beide Englisch).

## Mitmachen

Fehlerberichte, Fixes, Übersetzungen und Doku sind willkommen.

- **Code:** Lies zuerst [CONTRIBUTING.md](CONTRIBUTING.md) und eröffne ein Issue, bevor du ein Feature
  baust. Sind [good first issues](https://github.com/Abuarchiv/manawg/labels/good%20first%20issue)
  offen, fang damit an.
- **Ideen:** Eröffne einen [Feature-Wunsch](https://github.com/Abuarchiv/manawg/issues/new/choose).
- **Fragen:** Stell sie in den [Discussions](https://github.com/Abuarchiv/manawg/discussions).
- **Sicherheitsprobleme:** Melde sie vertraulich, siehe [SECURITY.md](SECURITY.md).

ManaWG hat Version 1.0 noch nicht erreicht. Die gehostete App auf [app.manawg.com](https://app.manawg.com) läuft mit dem Code
aus diesem Repository. Die Website liegt in
[manawg-landing](https://github.com/Abuarchiv/manawg-landing). Wenn ManaWG eurer WG hilft, hilft ein
Stern anderen, es zu finden.

## Lizenz

[Apache License 2.0](LICENSE). Komponenten Dritter stehen in
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Die Lizenz umfasst weder den Namen ManaWG noch das
Logo.
