import { berlinDayKey, endOfBerlinDay, toBerlinDayKey } from '@/core/utils/berlin-day';
import { parseTimestamp } from '@/core/utils/time';
import { isYearInRange } from '@/shared/lib/limits';

export interface AbsenceInput {
	id: string;
	memberId: string;
	memberName: string;
	startDate: string;
	endDate: string;
	reason: string | null;
}

/** The API lets only the member themselves or a flat admin remove an absence. */
export function canRemoveAbsence(
	absence: Pick<AbsenceInput, 'memberId'>,
	currentMemberId: string,
	isAdmin: boolean,
): boolean {
	return isAdmin || absence.memberId === currentMemberId;
}

/**
 * The period the form may send: ordered and inside the years the server accepts.
 * The end is checked at the end of its Berlin day, the instant the form sends.
 */
export function isAbsencePeriodValid(startDay: Date | null, endDay: Date | null): boolean {
	return (
		!!startDay &&
		!!endDay &&
		startDay <= endDay &&
		isYearInRange(startDay) &&
		isYearInRange(endDay) &&
		isYearInRange(endOfBerlinDay(endDay))
	);
}

export function getAbsentMemberIds(
	absences: Array<Pick<AbsenceInput, 'memberId' | 'startDate' | 'endDate'>>,
	at = Date.now(),
): string[] {
	return Array.from(
		new Set(
			absences
				.filter((absence) => isAbsenceActive(absence.startDate, absence.endDate, at))
				.map((absence) => absence.memberId),
		),
	);
}

/**
 * Ids of chores whose assignee is away when it matters: on the due day for upcoming
 * chores (as the rotation judges it), today for overdue ones.
 */
export function getAbsentAssigneeChoreIds(
	chores: Array<{ id: string; assignedMemberId: string | null; nextDueAt: string }>,
	absences: Array<Pick<AbsenceInput, 'memberId' | 'startDate' | 'endDate'>>,
	now = Date.now(),
): Set<string> {
	const ids = new Set<string>();
	if (absences.length === 0) return ids;
	for (const chore of chores) {
		if (!chore.assignedMemberId) continue;
		const dueAt = parseTimestamp(chore.nextDueAt);
		const at = dueAt === null ? now : Math.max(dueAt, now);
		if (getAbsentMemberIds(absences, at).includes(chore.assignedMemberId)) ids.add(chore.id);
	}
	return ids;
}

/** Who is away on a day ("2026-12-29"), whoever leaves first on top. */
export function absencesOn<T extends Pick<AbsenceInput, 'startDate' | 'endDate'>>(
	absences: readonly T[],
	day: string,
): T[] {
	return absences.filter(
		({ startDate, endDate }) => toBerlinDayKey(startDate) <= day && day <= toBerlinDayKey(endDate),
	);
}

function isAbsenceActive(startDate: string, endDate: string, at: number): boolean {
	const start = parseTimestamp(startDate);
	const end = parseTimestamp(endDate);
	if (start === null || end === null) return false;
	const day = berlinDayKey(new Date(at));
	return berlinDayKey(new Date(start)) <= day && day <= berlinDayKey(new Date(end));
}
