# internationalization Specification

## Purpose
Let every person use ManaWG in any language of the register (`LANGUAGES` in `apps/web/src/shared/i18n/locale.ts`: German, English, Spanish, French, Italian, Dutch, Polish, Portuguese and Turkish), with their own choice applied to the interface, server-generated messages and formatting, while German output stays unchanged.

## Requirements

### Requirement: Locale is resolved per request

The app SHALL render in the locale from the `manawg_locale` cookie when it holds a code of the register. Without a valid cookie it SHALL use the first `Accept-Language` tag (by q value) whose primary subtag is a code of the register. When the header names only other languages it SHALL use English, unless English is refused with `q=0`; without any language it SHALL use German. URLs SHALL NOT carry a locale. The document SHALL declare the register's `html` value as `lang` (`de`, `en-GB`, `es-ES`, `fr`, `it`, `nl`, `pl`, `pt-PT`, `tr`).

#### Scenario: Cookie wins over the browser
- **WHEN** a browser that prefers `de-DE` sends `manawg_locale=en`
- **THEN** the page SHALL render in English with `lang="en-GB"`

#### Scenario: English browser on first visit
- **WHEN** a browser without the cookie sends `Accept-Language: en-GB,en;q=0.9`
- **THEN** the page SHALL render in English

#### Scenario: Language without a translation
- **WHEN** a request carries an invalid cookie and `Accept-Language: sv-SE`
- **THEN** the page SHALL render in English

#### Scenario: No language at all
- **WHEN** a request carries neither a valid cookie nor an `Accept-Language` header
- **THEN** the page SHALL render in German

### Requirement: German output does not change

Introducing English SHALL NOT change any German text, metadata or OG data. OG images SHALL stay German in every locale; `og:locale` SHALL follow the request locale on `/`, `/discover/<module>` and `/invite/<token>` and SHALL stay `de_DE` elsewhere. German JSON-LD stays unchanged except that `inLanguage` SHALL list the `<html lang>` value of every supported locale, derived from the locale constant. The PWA manifest (`/manifest.webmanifest`) follows the request language for its description, shortcut texts and `lang`; its German output is unchanged.

#### Scenario: German head is identical
- **WHEN** `/`, `/login`, `/signup` and `/discover/<module>` render in German
- **THEN** their server `<head>` SHALL equal the output before this change, apart from per-request nonces and build hashes

### Requirement: The language choice persists for the person

Switching the language SHALL set the `manawg_locale` cookie for one year. When the person is signed in, the server SHALL store the locale on every membership of that account and in the account metadata. `PATCH /api/account` SHALL accept only codes of the register, SHALL answer `400` with a code for other values and `401` without a session. Failure to store the choice SHALL NOT undo the switch on this device. Creating, joining or claiming a membership SHALL store the request locale.

#### Scenario: Switch while signed in
- **WHEN** a signed-in member switches to English
- **THEN** all their memberships SHALL store `en` and the page SHALL reload in English

#### Scenario: Invalid locale
- **WHEN** a client sends `PATCH /api/account { "locale": "sv" }`
- **THEN** the server SHALL answer `400`

#### Scenario: Switch while signed out
- **WHEN** a visitor on the entry page switches to English
- **THEN** the cookie SHALL be set and later pages SHALL render in English

### Requirement: Server text uses the recipient's language

Push notifications, monthly statements, reminder mails and unsubscribe pages SHALL use the stored locale of the recipient membership. Mails and pages answering a request SHALL use the request locale. A push to members with different locales SHALL give each member their own language.

#### Scenario: Mixed WG push
- **WHEN** an expense notifies one member with locale `de` and one with `en`
- **THEN** the first SHALL receive German and the second English text with the amount formatted for their locale

### Requirement: Formatting and amount input follow the locale

Dates, numbers and currency SHALL be formatted with the register's Intl tag (`de-DE`, `en-GB`, `es-ES`, `fr-FR`, `it-IT`, `nl-NL`, `pl-PL`, `pt-PT`, `tr-TR`); short dates follow the register's day/month style: padded for German (`06.10.`), unpadded numeric for Spanish and Portuguese (`6/10`), a short month name otherwise (`6 Oct`). The currency SHALL come from the amount or the flat, never from the language, and its decimals from the currency registry. WG day boundaries SHALL follow the time zone of the WG, which is taken from the device that creates it, `Europe/Berlin` for older WGs. Amount input SHALL accept `12,50` and `12.50` as 12.50 in every locale; a three-digit tail after a single separator SHALL be read as grouping in the separator's locale convention and SHALL be rejected otherwise, as is a grouped number whose first group starts with `0` (`0,001`). CSV export in a language with a decimal point (English) SHALL use `,` as separator and `.` as decimal point, in every other language `;` and a decimal comma, for amounts and for fractional quantities alike. The inventory export SHALL name units and categories in the reader's language.

#### Scenario: English amount with grouping
- **WHEN** an English user enters `1,234.50`
- **THEN** the amount SHALL be 123450 cents

#### Scenario: German amount unchanged
- **WHEN** a German user enters `1.234,56`
- **THEN** the amount SHALL be 123456 cents

#### Scenario: Spanish amount
- **WHEN** a Spanish user enters `1.234,56`
- **THEN** the amount SHALL be 123456 cents

#### Scenario: Spanish CSV import
- **WHEN** a Spanish user imports a CSV with the columns `Fecha`, `Descripción`, `Coste` and the date `11/01/2024`
- **THEN** the date SHALL be read day first as 2024-01-11 and the amounts with a decimal comma

### Requirement: Display text is not stored or used as logic

New code SHALL NOT compare, parse or store localized display text. API responses SHALL carry codes or keys, not localized fallback names; a missing person name SHALL be `null` and clients SHALL show a localized "unknown" label.

#### Scenario: Unknown member name
- **WHEN** an API response refers to a member without a stored name
- **THEN** the name field SHALL be `null`

### Requirement: All languages stay complete

The build SHALL fail when a German catalog key has no counterpart in another language or vice versa, when a message has invalid ICU syntax, or when placeholder names differ between the languages. A ratchet check SHALL reject new hard-coded UI text in source files.

#### Scenario: Missing English key
- **WHEN** a German message is added without an English one
- **THEN** typecheck and the catalog test SHALL fail

#### Scenario: New hard-coded label
- **WHEN** a component adds a literal German button label
- **THEN** the architecture check SHALL fail
