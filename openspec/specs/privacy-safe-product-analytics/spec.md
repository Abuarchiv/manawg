# privacy-safe-product-analytics Specification

## Purpose
Measure whether visitors reach ManaWG's collaborative value without creating persistent analytics identities or collecting household content.

## Requirements

### Requirement: Minimal anonymous analytics
The app SHALL initialize PostHog only when configured and SHALL use the EU endpoint without cookies, persistent identifiers, person profiles, autocapture, or session replay.

#### Scenario: Analytics unavailable
- **WHEN** the project key is absent, blocked, or the provider is unavailable
- **THEN** every product flow continues without an error shown to the user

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

### Requirement: Invite step events
The invite step shown right after creating a WG SHALL capture `invite_step_shown` once its invite link is ready, `invite_step_shared` for every successful hand-on of the link, and `invite_step_skipped` when the creator goes to the flat without one. The only property is the `method` of `invite_step_shared`: `share` (share sheet completed), `copy` (link copied, also when the share button falls back to the clipboard) or `whatsapp` (WhatsApp link tapped); any other value is sent as `copy`.

#### Scenario: The share sheet is cancelled
- **WHEN** the creator closes the share sheet without sharing, or copying the link fails
- **THEN** no `invite_step_shared` event is captured

#### Scenario: The creator goes to the flat after sharing
- **WHEN** the creator taps "to the flat" after a successful share in the same step
- **THEN** `invite_step_skipped` is not captured

#### Scenario: The creator shows the QR code
- **WHEN** the creator opens the QR code of the invitation in the step
- **THEN** no event is captured, and going to the flat afterwards does not capture `invite_step_skipped`

### Requirement: Invite card events
The invite card on the WG home SHALL capture `invite_card_shared` for every successful hand-on of the link. Its only property is the `method`: `share` (share sheet completed), `copy` (link copied, also when the share button falls back to the clipboard) or `whatsapp` (WhatsApp link tapped); any other value is sent as `copy`.

#### Scenario: Sharing from the card is cancelled
- **WHEN** the member closes the share sheet without sharing, or copying the link fails
- **THEN** no `invite_card_shared` event is captured

### Requirement: Honest disclosure
Public metadata and a reachable privacy page SHALL accurately describe the anonymous analytics provider, region, collected data, disabled features, purpose, and blocking behavior.

#### Scenario: Privacy disclosure is reachable
- **WHEN** a visitor opens the privacy page or inspects the public metadata
- **THEN** the disclosure identifies PostHog EU, the anonymous events collected, the disabled tracking features, the product-improvement purpose, and that the app remains usable when analytics is unavailable
