# activity-timeline Specification

## Purpose
Give members an accurate activity history and a complete data export.

## Requirements

### Requirement: Feed shows member activity truthfully

The dashboard feed and chronicle SHALL include only member-written announcements, SHALL attribute bought items to the buyer (falling back to the adder), and SHALL sort them by purchase time. Chat and duplicate audit rows SHALL be excluded in the query so they do not consume the row limit. Absences SHALL use their creation time.

#### Scenario: Chat noise
- **WHEN** many chat audit rows exist
- **THEN** they SHALL NOT crowd out other activity

### Requirement: Timeline can page and filter by person

The activity endpoint SHALL accept `limit` (default 80, clamped to 80..320). The page SHALL offer to load older entries, note that filters apply to the loaded entries only, and offer a "Wer" filter in the filter sheet that selects one member.

#### Scenario: Older entries
- **WHEN** a member loads older entries
- **THEN** the timeline SHALL request a larger limit up to 320

### Requirement: Export is complete and readable

The export SHALL include chore completions and inventory, member names for references, and extra fields (recurrence, buyer, purchase time, pause time, payment parties). CSV timestamps SHALL be written as `YYYY-MM-DD HH:mm` in the flat's time zone and splits as `Name: 12,34; Name2: 5,00`, with the decimals of the row's currency. JSON SHALL stay unchanged.

#### Scenario: CSV timestamp
- **WHEN** a timestamp column is exported as CSV
- **THEN** it SHALL be in the flat's time with minute precision

### Requirement: Feed renders in the reader's language

New activity entries SHALL be rendered in the reader's language, including the second-person form for the reader's own actions. Entries written before this change SHALL show their stored German text. The stored summary of new entries SHALL stay German and identical to today's wording, and audit metadata SHALL NOT contain post or chat content.

#### Scenario: English reader sees new entry
- **WHEN** an English reader opens the feed after a flatmate added an expense
- **THEN** the entry SHALL be in English

#### Scenario: Old entry
- **WHEN** an English reader opens an entry stored before this change
- **THEN** the stored German text SHALL be shown
