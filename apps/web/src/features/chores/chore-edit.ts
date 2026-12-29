import { dueAtForDay, dueDayKey } from '@/features/chores/chore-due-date';
import type { Chore, ScheduleMode } from '@/features/chores/components/chore-types';

/** The fields `PATCH /chores/<id>` accepts from the edit form; only changed ones are set. */
export interface ChoreEditChanges {
	title?: string;
	assignedMemberId?: string | null;
	nextDueAt?: string;
	intervalDays?: number;
	recurrenceType?: Chore['recurrenceType'];
	scheduleMode?: ScheduleMode;
	/** `null` clears the notes. */
	notes?: string | null;
	effort?: number;
}

/** The values the edit form holds while it is open. */
export interface ChoreEditForm {
	title: string;
	assigned: string;
	dueDay: string;
	interval: number;
	recurrenceType: Chore['recurrenceType'];
	scheduleMode: ScheduleMode;
	notes: string;
	effort: number;
}

/** How an edit save ended; a conflict means another change landed first and the list reloads. */
export type ChoreEditResult = 'saved' | 'conflict' | 'failed';

/** Rows from an older server carry neither field; they behave as the defaults. */
export const choreScheduleMode = (chore: Chore): ScheduleMode => chore.scheduleMode ?? 'floating';
export const choreEffort = (chore: Chore): number => chore.effort ?? 1;

/** Compares the form with the stored chore; an empty result means nothing to save. */
export function diffChoreEdit(chore: Chore, form: ChoreEditForm, zone: string): ChoreEditChanges {
	const changes: ChoreEditChanges = {};
	const title = form.title.trim();
	if (title && title !== chore.title) changes.title = title;
	if (form.assigned !== (chore.assignedMemberId ?? '')) {
		changes.assignedMemberId = form.assigned || null;
	}
	if (form.dueDay && form.dueDay !== dueDayKey(chore.nextDueAt, zone)) {
		const dueAt = dueAtForDay(form.dueDay, zone, chore.nextDueAt);
		if (dueAt) changes.nextDueAt = dueAt;
	}
	if (form.interval !== chore.intervalDays || form.recurrenceType !== chore.recurrenceType) {
		changes.intervalDays = form.interval;
		changes.recurrenceType = form.recurrenceType;
	}
	if (form.scheduleMode !== choreScheduleMode(chore)) changes.scheduleMode = form.scheduleMode;
	const notes = form.notes.trim();
	if (notes !== (chore.notes ?? '')) changes.notes = notes || null;
	if (form.effort !== choreEffort(chore)) changes.effort = form.effort;
	return changes;
}

/** After a version conflict: untouched fields follow `latest`, touched fields keep what was typed. */
export function rebaseChoreEdit(
	base: Chore,
	latest: Chore,
	form: ChoreEditForm,
	zone: string,
): ChoreEditForm {
	const rhythmTouched =
		form.interval !== base.intervalDays || form.recurrenceType !== base.recurrenceType;
	return {
		title: form.title.trim() === base.title ? latest.title : form.title,
		assigned:
			form.assigned === (base.assignedMemberId ?? '')
				? (latest.assignedMemberId ?? '')
				: form.assigned,
		dueDay:
			form.dueDay === dueDayKey(base.nextDueAt, zone)
				? dueDayKey(latest.nextDueAt, zone)
				: form.dueDay,
		interval: rhythmTouched ? form.interval : latest.intervalDays,
		recurrenceType: rhythmTouched ? form.recurrenceType : latest.recurrenceType,
		scheduleMode:
			form.scheduleMode === choreScheduleMode(base) ? choreScheduleMode(latest) : form.scheduleMode,
		notes: form.notes.trim() === (base.notes ?? '') ? (latest.notes ?? '') : form.notes,
		effort: form.effort === choreEffort(base) ? choreEffort(latest) : form.effort,
	};
}
