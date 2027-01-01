import type { AbsenceInput } from '@/features/chores/absence';

export type RecurrenceType = 'days' | 'months';
export type ScheduleMode = 'floating' | 'fixed';

export interface Chore {
	id: string;
	title: string;
	createdAt?: string;
	/** Who wrote the title, where that is known; only the list carries it. */
	authorMemberId?: string | null;
	intervalDays: number;
	recurrenceType: RecurrenceType;
	/** `'fixed'` keeps the weekday or day of month; absent on rows from an older server. */
	scheduleMode?: ScheduleMode;
	/** What counts as done. */
	notes?: string | null;
	/** Relative workload 1-3 in the fairness score. */
	effort?: number;
	nextDueAt: string;
	/** Original month-end day of a monthly cadence; the server advances due dates from it. */
	anchorAt?: string;
	assignedMemberId: string | null;
	lastCompletedAt: string | null;
	lastCompletedByName: string | null;
	/** Its assignee has asked on the noticeboard who takes it over; absent from an older server. */
	swapRequested?: boolean;
	/** Done on this device, still in the offline queue. */
	unsent?: boolean;
	openGapCountForAssignee: number;
	/** Version of the chore as listed; an edit sends it back to detect a concurrent save. */
	updatedAt?: string;
}

/** A chore as the plan shows it: the list data plus what only the client derives. */
export interface PlanChore extends Chore {
	assigneeAbsent?: boolean;
	/** A round done before the last one; only the last one can be taken back. */
	earlier?: boolean;
}

export interface ChoreCompletion {
	choreId: string;
	completedAt: string;
	completedByName: string;
}

export interface ChoreListResponse {
	chores: Chore[];
	/** What was done since Monday, oldest first; absent from an older server. */
	weekCompletions?: ChoreCompletion[];
	/** Completions per member in the last 30 days; absent from an older server. */
	recentCompletions?: Record<string, number>;
	/** Completions per member since the start of the month. */
	monthCompletions?: Record<string, number>;
}

export interface AbsenceListResponse {
	absences: AbsenceInput[];
}

// Minimal member shape needed by the chore/absence selects. Structurally a
// subset of the WgContext `Member`, so passing `useWg().members` in is safe.
export interface ChoreMember {
	id: string;
	name: string;
}
