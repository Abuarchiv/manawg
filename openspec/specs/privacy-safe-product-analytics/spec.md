# privacy-safe-product-analytics Specification

## Purpose
Measure whether visitors reach ManaWG's collaborative value without creating persistent analytics identities or collecting household content.

## Requirements

### Requirement: Minimal anonymous analytics
The app SHALL send analytics only when configured, to the EU capture endpoint of PostHog with its own sender and no analytics SDK, without cookies, browser storage, persistent identifiers, person profiles, autocapture, or session replay. Local builds, preview deployments, automated browsers and known crawlers SHALL send nothing.

#### Scenario: Analytics unavailable
- **WHEN** the project key is absent, blocked, or the provider is unavailable
- **THEN** every product flow continues without an error shown to the user

#### Scenario: An event at page load
- **WHEN** an event happens right after the page loaded
- **THEN** it is sent at once; there is nothing to wait for

### Requirement: Common properties
Every event SHALL carry only fixed or checked values: the host, the page path as a route template, the user agent, `$browser`, `$os`, `$device_type`, `surface` (`browser` or `pwa`), `locale` (a language the app ships) and `app_version`. The native app sends `surface` `android-app` or `ios-app` and no `$browser`. `$referring_domain` (domain only), `utm_source`, `utm_medium` and `ref` go on the first page view and on the activation and funnel events, held in memory only.

### Requirement: Page views and web vitals
The app SHALL send one `$pageview` for the first load and one for each change of path. It SHALL send one `$web_vitals` event per page load when the page is first hidden, with the rounded LCP, CLS, INP and FCP values it has.

#### Scenario: A sheet adds a history entry
- **WHEN** the history changes and the path stays the same
- **THEN** no page view is sent

### Requirement: Feature use
A successful write SHALL send `feature_used` with a `feature` (`expenses`, `settlement`, `recurring`, `chores`, `shopping`, `supplies`, `pinboard`, `chat`, `calendar` or `import`) and an `action` (`create`, `update`, `delete` or `complete`), and nothing else about it. Reads, read receipts and failed requests send nothing.

#### Scenario: A write waits for the network
- **WHEN** a queued write is replayed successfully
- **THEN** it is counted once, at the replay

#### Scenario: A booking moves its fixed cost on
- **WHEN** an expense is booked from a fixed cost and the app then advances its due date
- **THEN** only the expense is counted

### Requirement: Error screens, installation and push
The app SHALL send `error_shown` with the `boundary` name when an error screen appears, `pwa_installed` when the browser reports the installation, and `push_enabled` when somebody turns notifications on; the silent renewal of a subscription does not count. The last two have no properties of their own.

### Requirement: Activation events
The app SHALL capture successful WG creation and successful WG joining. Event properties MUST NOT include personal identity, WG identity, invite codes, household content, financial data, or free-form user input.

#### Scenario: WG creation fails
- **WHEN** a creation request fails
- **THEN** no successful creation event is captured

### Requirement: Funnel events
The app SHALL capture the funnel steps `signup_started`, `signup_submitted`, `signup_confirmed`, `login_completed`, `invite_opened`, `invite_join_clicked`, `invite_join_failed`, `first_expense_created` and `first_shopping_item_added`, each once per occurrence. `invite_opened` counts a page a person has seen, a dead link included; `invite_join_clicked` means the first tap on a join button of that page load, signed in or not; someone who taps it, signs up and comes back sends neither event again; `invite_join_failed` means a join was attempted and rejected. `first_expense_created` means the first expense as this device sees the WG (an empty list), so it can repeat per device and is missed for expenses queued offline; `first_shopping_item_added` follows the same rule for the shopping list. `signup_started` means the sign-up form was shown, counted once per page session without storing anything. The only event property is the API error code of `invite_join_failed`; it MUST be a lowercase snake-case code and is replaced by `other` otherwise.

#### Scenario: Invite join is rejected
- **WHEN** joining a WG through an invitation fails
- **THEN** `invite_join_failed` is captured with the error code and without the invite token, the name or any WG identity

#### Scenario: A dead invite link is opened
- **WHEN** an invitation page opens on an invalid or expired link
- **THEN** `invite_opened` is captured and `invite_join_failed` is not

#### Scenario: A messenger fetches the link for its preview
- **WHEN** a page is loaded by the link-preview agent of WhatsApp, Telegram, Slack or iMessage, or stays in the background
- **THEN** `invite_opened` is not captured until a person looks at the page

#### Scenario: A guest taps the join button
- **WHEN** a visitor without a session taps the join button on the invitation page
- **THEN** `invite_join_clicked` is captured before the sign-up page opens

#### Scenario: Sign-in is confirmed by the server
- **WHEN** `/auth/callback` establishes a session
- **THEN** the page it redirects to sends `signup_confirmed` or `login_completed` exactly once and the one-shot marker cookie is deleted. The cookie `manawg_funnel` lives two minutes, holds only the step name and carries no identifier

### Requirement: Where people stop
The app SHALL capture `signup_form_used` for the first input in a field of the sign-up form, once per page session, and `google_started` when somebody taps the Google button to sign in or up. It SHALL capture `auth_failed` when a sign-in or sign-up request fails, with a `step` (`google`, `code_request`, `code_verify`, `password`, or `callback` for the page an external sign-in or a mailed link fails back to) and the API error `code` under the rules of `invite_join_failed`. It SHALL capture `prompt_step` with a `prompt` (`push` or `install`) and a `step` (`shown`, `opened`, `accepted`, `dismissed` or `blocked`). `shown` counts once per page load, also when the offer is mounted again. A `callback` failure counts once: a reload of the page does not count again. The address, the name, the mailed code and the password never go along.

#### Scenario: A mailed code is wrong
- **WHEN** the server rejects the typed code
- **THEN** `auth_failed` is captured with `step` `code_verify` and the error code, without the typed code or the address

#### Scenario: A field is left empty
- **WHEN** the form refuses the input before a request is made
- **THEN** no `auth_failed` event is captured

#### Scenario: The install card waits
- **WHEN** the install card is held back behind the invitation card
- **THEN** `prompt_step` `shown` is captured only once the card is visible

### Requirement: The same steps in the native app
The native app SHALL send `signup_submitted`, `signup_confirmed`, `login_completed`, `wg_created`, `wg_joined`, `auth_failed`, `invite_opened` and `invite_join_failed` with the meaning and properties they have in the web app, and none of the other funnel events.

#### Scenario: An invitation link opens the app
- **WHEN** the system hands an invitation link to the app and the invitation, or that it is dead, is on screen
- **THEN** `invite_opened` is captured once without the invite token, also when the guest signs up and comes back to the invitation

#### Scenario: Somebody joined before
- **WHEN** the server answers that the person already lives in the flat and the app opens it
- **THEN** no `invite_join_failed` event is captured

### Requirement: Sharing from the settings and cancelled shares
The invite sheet in the settings SHALL capture `invite_sheet_shared` with the `method` `share` or `copy` for every successful hand-on of the link. Closing a share sheet without sharing SHALL capture `invite_share_cancelled` without properties, wherever it was opened.

### Requirement: Invite step events
The invite step shown right after creating a WG SHALL capture `invite_step_shown` once its invite link is ready, `invite_step_shared` for every successful hand-on of the link, and `invite_step_skipped` when the creator goes to the flat without one. The only property is the `method` of `invite_step_shared`: `share` (share sheet completed), `copy` (link copied, also when the share button falls back to the clipboard), `whatsapp` (WhatsApp link tapped) or `qr` (QR code shown); any other value is sent as `copy`.

#### Scenario: The share sheet is cancelled
- **WHEN** the creator closes the share sheet without sharing, or copying the link fails
- **THEN** no `invite_step_shared` event is captured

#### Scenario: The creator goes to the flat after sharing
- **WHEN** the creator taps "to the flat" after a successful share in the same step
- **THEN** `invite_step_skipped` is not captured

#### Scenario: The creator shows the QR code
- **WHEN** the creator opens the QR code of the invitation in the step
- **THEN** `invite_step_shared` is captured with the `method` `qr`, and going to the flat afterwards does not capture `invite_step_skipped`

### Requirement: Invite card events
The invite card on the WG home SHALL capture `invite_card_shared` for every successful hand-on of the link. Its only property is the `method`: `share` (share sheet completed), `copy` (link copied, also when the share button falls back to the clipboard), `whatsapp` (WhatsApp link tapped) or `qr` (QR code shown); any other value is sent as `copy`.

#### Scenario: Sharing from the card is cancelled
- **WHEN** the member closes the share sheet without sharing, or copying the link fails
- **THEN** no `invite_card_shared` event is captured

### Requirement: Honest disclosure
Public metadata and a reachable privacy page SHALL accurately describe the anonymous analytics provider, region, collected data, disabled features, purpose, and blocking behavior.

#### Scenario: Privacy disclosure is reachable
- **WHEN** a visitor opens the privacy page or inspects the public metadata
- **THEN** the disclosure identifies PostHog EU, the anonymous events collected, the disabled tracking features, the product-improvement purpose, and that the app remains usable when analytics is unavailable
