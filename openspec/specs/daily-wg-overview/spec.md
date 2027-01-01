# daily-wg-overview Specification

## Purpose
Give WG members a discoverable daily overview that separates their own actions from household context and shows reliable navigation counts and chore rotation. Keep financial information, loading/error states, and existing mutations trustworthy on small phones in both themes.

## Requirements

### Requirement: Primary destinations and related pages remain reachable

The application SHALL offer Start, Plan, Einkauf, Geld, and Chat as primary destinations. The calendar SHALL belong to Plan; supplies to Einkauf; fixed costs, reminders, import, and statement to Geld; and activity and pinboard to Start. Such a related page SHALL keep its tab active. Existing route URLs SHALL continue to resolve.

#### Scenario: Calendar is opened through an existing deep link
- **WHEN** a member opens the existing WG calendar URL
- **THEN** the calendar SHALL load with Plan active and a way back to Plan

#### Scenario: Navigation is used on a narrow phone
- **WHEN** a changed view is rendered at a 320px viewport
- **THEN** all five tabs SHALL remain visible without horizontal page overflow, with the active tab indicated independently of color

### Requirement: Counts describe known actionable state

Tab badges SHALL represent the current member's due/overdue chores and server-confirmed unread chat messages. Confirmed zero counts SHALL omit the badge. Unavailable or still-loading counts SHALL NOT be converted into a confirmed numeric zero. Counts greater than 9 SHALL be shown as "9+" while assistive technology is told the number and what it counts.

#### Scenario: A read has not succeeded
- **WHEN** a count source is loading or fails without prior data
- **THEN** navigation SHALL NOT present a fabricated zero or an all-clear statement, and the loading/unavailable state SHALL be distinguishable from a successful empty result

#### Scenario: A mutation changes the active module
- **WHEN** a chore mutation succeeds, rolls back, or is queued offline under the existing behavior
- **THEN** its displayed count SHALL agree with the currently visible module state and SHALL reconcile with the next authoritative response

#### Scenario: Chat is opened but its read acknowledgement fails
- **WHEN** navigation enters Chat and the server has not confirmed that messages were read
- **THEN** the unread count SHALL NOT be cleared solely because Chat is the current route

### Requirement: Personal home items distinguish ownership and preserve financial meaning

Start SHALL show "Für dich" with the current member's own chores, personal pending requests, and personal settlement directions. Other members' chores SHALL NOT be presented as the current member's responsibility. Shared shopping and recurring-cost notices SHALL remain reachable and explicitly identify their shared context. Settlement counterparties, amounts, signs, and currencies SHALL agree with Ausgaben for the same data snapshot.

#### Scenario: Several members have outstanding chores
- **WHEN** Start derives its personal list
- **THEN** only the current member's chores SHALL appear as personally actionable, while other members' chores remain available in the Putzplan (unassigned due chores may be offered for takeover)

#### Scenario: A member has several settlements or currencies
- **WHEN** the financial data contains multiple counterparties or currencies
- **THEN** each personal settlement SHALL retain its own identity, amount, direction, and currency without missing or duplicated rows

#### Scenario: Financial data cannot be read
- **WHEN** required financial data is unavailable
- **THEN** Start SHALL NOT show fabricated balances or an "all settled" state and SHALL preserve the current financial failure behavior

### Requirement: Start lists only the next events

Start SHALL list at most two events that are not over, up to the end of tomorrow in the flat's time zone. It SHALL NOT list other members' chores.

#### Scenario: An event is further away
- **WHEN** the next event is the day after tomorrow or later
- **THEN** Start SHALL NOT list it, and it SHALL remain visible in the calendar

#### Scenario: Event data cannot be loaded
- **WHEN** the event source fails while the device is online
- **THEN** Start SHALL show a load error with a way to retry, while the chore information remains visible

### Requirement: The chore sheet shows the next predicted assignee

Putzplan rows SHALL identify the current assignee. The chore sheet and the dialog that confirms completing a late chore SHALL show the next predicted assignee using the same eligibility and rotation rules as chore completion. Absent and deactivated members SHALL NOT be presented as eligible next assignees. The current named row action and confirmation SHALL remain the way to complete a chore; no ambiguous duplicate global completion action SHALL be added.

#### Scenario: The next eligible member is the current viewer
- **WHEN** the current rotation calculation selects the viewer
- **THEN** the sheet SHALL express the next person naturally as "Du" while keeping the current assignee unambiguous

#### Scenario: No member is currently eligible
- **WHEN** the rotation cannot select an available next member
- **THEN** the sheet SHALL NOT invent a next assignee or imply a successful future assignment

### Requirement: Existing secondary destinations and corrected interactions remain intact

The existing Erinnerungen destination SHALL be reachable from the menu of the expense list. On Start, activity SHALL be folded behind one row when more than three entries exist. The port SHALL preserve current idempotency, retries, offline actions, shared-cache reconciliation, loading headers, legal links, settings anchors, and Auth-provider behavior.

#### Scenario: A completion request has an uncertain result
- **WHEN** an existing Home or Putzplan completion request is retried after a network error, 5xx, or 429 response
- **THEN** the current safe retry/idempotency behavior SHALL remain intact and SHALL NOT create a second completion because of this UI port

#### Scenario: A user needs reminder history
- **WHEN** a member opens the menu of the expense list
- **THEN** its Erinnerungen item SHALL be keyboard-operable and route to the existing reminder history

### Requirement: Changed views meet the current phone and theme contract

Changed views SHALL work at 320px and 390px in light and dark mode, retain at least 44px interaction targets, visible focus, readable labels and state indicators, and the existing reduced-motion/transparency/contrast behavior. Content SHALL use the current neutral design tokens; navigation glass SHALL remain confined to the authorized navigation layer. Existing toast placement above any retained thumb action SHALL not regress.

#### Scenario: Long names and large counts appear on a phone
- **WHEN** a changed view contains long chore/member names, several currencies, and a count above 99
- **THEN** its labels and actions SHALL remain usable without clipped focus indicators, hidden destinations, overlapping touch targets, or horizontal page overflow

#### Scenario: A user requests reduced motion or increased contrast
- **WHEN** platform accessibility preferences are enabled
- **THEN** the changed views SHALL retain the current static motion fallback, visible focus, and opaque/high-contrast navigation fallback

### Requirement: Own later chores are not listed as due

An own chore that is four or more days away SHALL NOT be listed as a row on Start. When the top of Start shows the quiet strip instead of a chore, the strip SHALL name the member's next chore and its day. Overdue status SHALL be derived from the calendar day in the flat's time zone.

#### Scenario: Own chore next week
- **WHEN** a member's only chore is due in five days and no unassigned chore is due
- **THEN** Start SHALL name it as the next turn and SHALL NOT list it as a row
