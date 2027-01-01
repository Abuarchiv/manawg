import { dayKeyOf, endOfDay, toDayKey } from '@/core/utils/flat-day';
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
 * The end is checked at the end of its day, the instant the form sends.
 */
export function isAbsencePeriodValid(
	startDay: Date | null,
	endDay: Date | null,
	zone: string,
): boolean {
	return (
		!!startDay &&
		!!endDay &&
		startDay <= endDay &&
		isYearInRange(startDay) &&
		isYearInRange(endDay) &&
		isYearInRange(endOfDay(endDay, zone))
	);
}

export function getAbsentMemberIds(
	absences: Array<Pick<AbsenceInput, 'memberId' | 'startDate' | 'endDate'>>,
	zone: string,
	at = Date.now(),
): string[] {
	return Array.from(
		new Set(
			absences
				.filter((absence) => isAbsenceActive(absence.startDate, absence.endDate, at, zone))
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
	zone: string,
	now = Date.now(),
): Set<string> {
	const ids = new Set<string>();
	if (absences.length === 0) return ids;
	for (const chore of chores) {
		if (!chore.assignedMemberId) continue;
		const dueAt = parseTimestamp(chore.nextDueAt);
		const at = dueAt === null ? now : Math.max(dueAt, now);
		if (getAbsentMemberIds(absences, zone, at).includes(chore.assignedMemberId)) ids.add(chore.id);
	}
	return ids;
}

/** Who is away on a day ("2026-12-29"), whoever leaves first on top. */
export function absencesOn<T extends Pick<AbsenceInput, 'startDate' | 'endDate'>>(
	absences: readonly T[],
	day: string,
	zone: string,
): T[] {
	return absences.filter(
		({ startDate, endDate }) => toDayKey(startDate, zone) <= day && day <= toDayKey(endDate, zone),
	);
}

function isAbsenceActive(startDate: string, endDate: string, at: number, zone: string): boolean {
	const start = parseTimestamp(startDate);
	const end = parseTimestamp(endDate);
	if (start === null || end === null) return false;
	const day = dayKeyOf(new Date(at), zone);
	return dayKeyOf(new Date(start), zone) <= day && day <= dayKeyOf(new Date(end), zone);
}
