# expense-recording Specification

## Purpose
Let members record, correct, find and import shared expenses accurately, including when they are offline or when expenses repeat automatically.

## Requirements

### Requirement: Expense date is chosen and validated

The expense form SHALL let the member choose the expense day (default today, not after today, prefilled when editing). The client SHALL send `occurredAt` only when the chosen day differs from the default, and offline queue payloads SHALL carry it. The server SHALL validate `occurredAt` on create and update with one range: at most 2 days in the future and at most 5 years in the past, otherwise `occurred_at_invalid`. The form SHALL also reject a newly picked day older than that range before sending, while an edited expense SHALL keep its stored day even when it is older.

#### Scenario: Backdated expense
- **WHEN** a member records an expense for an earlier day
- **THEN** the expense SHALL be stored and listed under that day

#### Scenario: Date out of range
- **WHEN** a request carries an `occurredAt` more than 2 days ahead or more than 5 years back
- **THEN** the server SHALL reject it with `occurred_at_invalid` and change nothing

#### Scenario: Recorded offline
- **WHEN** an expense with a chosen date is queued offline and later replayed
- **THEN** the stored expense SHALL keep the chosen date

### Requirement: Equal split can target selected participants

The equal-split mode SHALL offer one checkbox per active member, all preselected, and SHALL NOT allow deselecting the last participant. The selection SHALL be kept in the draft, and an existing expense or recurring template whose shares are equal among a subset SHALL reopen as an equal split of that subset.

#### Scenario: Subset split
- **WHEN** a member deselects one member and saves an equal split
- **THEN** only the selected members SHALL receive shares

### Requirement: Edits disclose locked settlements

When an edit would change or remove the share of a member that is already marked as paid, the form SHALL say so before saving, name the affected shares, and SHALL NOT offer the save, because the server refuses it. The payer's own share SHALL NOT count.

#### Scenario: Paid share affected
- **WHEN** a member edits the amount of an expense that has a paid share
- **THEN** the form SHALL state that the paid share cannot change and SHALL disable saving until the payment is reopened or the share is back at its paid amount

### Requirement: Expense currency is fixed after recording

An edit SHALL NOT change the currency of a recorded expense; the server ignores a currency in the edit request.

#### Scenario: Currency sent with an edit
- **WHEN** an edit request carries a currency different from the recorded one
- **THEN** the expense SHALL keep its recorded currency

### Requirement: New entries use the flat's currency

A new expense or recurring template without a currency SHALL be stored in the flat's currency. Amounts SHALL be whole numbers of the smallest unit of their currency, read and shown with that currency's decimals (none for JPY, three for KWD), from 1 to 1,000,000,000 units. A recurring template SHALL keep its currency: every booking from it SHALL be in that currency even after the flat switched, a booking request naming another one SHALL be refused with `currency_invalid`, and an edit naming another one with `recurring_currency_fixed`. A queued offline action without a currency SHALL be sent as EUR.

#### Scenario: Flat switched after a template was made
- **WHEN** a flat changes from EUR to CHF and then books a fixed cost created in EUR
- **THEN** the expense SHALL be in EUR

#### Scenario: Currency without decimals
- **WHEN** a member of a JPY flat enters `1250`
- **THEN** the stored amount SHALL be 1250

### Requirement: Imported rows keep their currency

An imported row SHALL be stored in the supported currency its file names for it, and in the flat's currency when it names none. A row with an unknown currency SHALL be listed as rejected. Preview and result SHALL show one total per currency. When the flat's currency changed between preview and commit, the commit SHALL answer `payload_changed`.

#### Scenario: Mixed file
- **WHEN** a file holds EUR and CHF rows
- **THEN** each expense SHALL keep its currency and the preview SHALL show two totals

### Requirement: Expense list can be searched and filtered

With six or more entries the list SHALL offer a text search over description and payer name and a segment "Alle", "Von mir bezahlt" and "Ich bin beteiligt". Filtering SHALL happen before month grouping and SHALL NOT change balances.

#### Scenario: No match
- **WHEN** a filter matches no expense
- **THEN** the list SHALL show "Keine passenden Ausgaben" (for a text search "Nichts zu „{query}“ gefunden") and balances SHALL stay unchanged

### Requirement: Import de-duplicates against existing expenses only

Import SHALL skip a row only when an existing WG expense has the same key. Repeated rows inside the file SHALL be imported with a distinguishing `|#n` suffix. Member matching SHALL accept fuzzy matches only above a name-length dependent threshold, SHALL NOT reuse exactly matched members, and SHALL label fuzzy suggestions for review. Rows that cannot be read SHALL be listed with row, reason and description, and error messages SHALL name description, date and amount. An import that inserts no expense SHALL NOT notify the WG or write an audit entry.

#### Scenario: Two identical rows in one file
- **WHEN** a file contains the same expense twice and the WG has none of them
- **THEN** both SHALL be imported

#### Scenario: Unreadable rows
- **WHEN** a Splitwise, Splid, Tricount or Settle Up file contains unreadable rows
- **THEN** the preview SHALL list them, and a file with no readable row SHALL report `rows_unreadable`

### Requirement: Recurring expenses book once and stay controlled

Recording a recurring expense SHALL advance its template on the server within the booking transaction. A booking that carries the template version it was built from SHALL be refused with `409 recurring_expense_changed` when the template was edited since, and a booking without that version SHALL be accepted unchanged. Advancing without a booked expense for the current due date SHALL fail with `409 recurring_expense_not_booked` and no audit entry. Pause, edit and delete SHALL be limited to the creator or an admin. Booking SHALL be offered only to members the server accepts. A due template that names a member who moved out SHALL be paused and SHALL produce one activity entry. The form SHALL announce how many past bookings a past start date will create.

#### Scenario: Advance without booking
- **WHEN** a client asks to advance a template that has no expense for its current due date
- **THEN** the server SHALL respond `409 recurring_expense_not_booked`

#### Scenario: Another member edits
- **WHEN** a member who is neither creator nor admin opens a recurring expense
- **THEN** pause, edit and delete SHALL be hidden with an explanatory hint
