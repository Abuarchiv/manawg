export const CHORE_TITLE_MIN = 1;
export const CHORE_TITLE_MAX = 120;
export const ABSENCE_REASON_MAX = 120;
export const CHORE_INTERVAL_MIN = 1;
// Cap depends on unit: 365 days or 60 months (5 years), both reasonable for a WG.
export const CHORE_INTERVAL_MAX_DAYS = 365;
export const CHORE_INTERVAL_MAX_MONTHS = 60;
// Mirrors ChoreScheduleMode in the chores schema.
export const CHORE_SCHEDULE_MODES = ['floating', 'fixed'] as const;
/** What counts as done; mirrored by the `chores_notes_length_check` constraint. */
export const CHORE_NOTES_MAX = 300;
export const CHORE_EFFORT_MIN = 1;
export const CHORE_EFFORT_MAX = 3;
