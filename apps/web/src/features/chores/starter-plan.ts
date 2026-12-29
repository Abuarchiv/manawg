import { dayKeyOf, toDayKey } from '@/core/utils/flat-day';
import { MS_PER_DAY, parseTimestamp } from '@/core/utils/time';
import { type AbsenceInput, getAbsentMemberIds } from '@/features/chores/absence';
import { dueAtForDay } from '@/features/chores/chore-due-date';

type Absences = Array<Pick<AbsenceInput, 'memberId' | 'startDate' | 'endDate'>>;

/** Chores created or planned together start today and are spread over this many days. */
export const SPREAD_DAYS = 7;

/** The day `offset` days from today. */
export function dayFromToday(offset: number, now: Date, zone: string): string {
	// Noon UTC of that day: whole days can be added without hitting a clock change.
	const today = Date.parse(`${dayKeyOf(now, zone)}T12:00:00Z`);
	return new Date(today + offset * MS_PER_DAY).toISOString().slice(0, 10);
}

/**
 * Whose turn the chore is that stands at `turn` of the ring: the next member from there who is
 * around at `at`. Null when everybody is away.
 */
function memberAtTurn(
	memberIds: string[],
	turn: number,
	absences: Absences,
	zone: string,
	at: number,
) {
	const away = new Set(getAbsentMemberIds(absences, zone, at));
	for (let offset = 0; offset < memberIds.length; offset += 1) {
		const index = (turn + offset) % memberIds.length;
		const id = memberIds[index];
		if (id && !away.has(id)) return { id, next: index + 1 };
	}
	return null;
}

/**
 * First due date and assignee for chores created in one go: one per day from today, round the
 * week, and the flatmates take turns. `created` continues the turns after an interrupted run.
 */
export function planStarterChores({
	count,
	created = 0,
	memberIds,
	absences,
	zone,
	now = new Date(),
}: {
	count: number;
	created?: number;
	memberIds: string[];
	absences: Absences;
	zone: string;
	now?: Date;
}): { nextDueAt: string; assignedMemberId: string | null }[] {
	let turn = created;
	return Array.from({ length: count }, (_, index) => {
		const day = dayFromToday((created + index) % SPREAD_DAYS, now, zone);
		const nextDueAt = dueAtForDay(day, zone) ?? now.toISOString();
		const picked = memberAtTurn(memberIds, turn, absences, zone, Date.parse(nextDueAt));
		turn = picked?.next ?? turn + 1;
		return { nextDueAt, assignedMemberId: picked?.id ?? null };
	});
}

interface DividableChore {
	id: string;
	assignedMemberId: string | null;
	nextDueAt: string;
	unsent?: boolean;
}

/**
 * When every chore lies with one and the same of at least two members: who should take which
 * so that they take turns in the order of the due dates. Only the chores that change hands are
 * returned; null when there is nothing to divide.
 */
export function planDivide<T extends DividableChore>(
	chores: T[],
	memberIds: string[],
	absences: Absences,
	zone: string,
	now = Date.now(),
): { holderId: string; changes: { chore: T; assignedMemberId: string }[] } | null {
	const holderId = chores[0]?.assignedMemberId;
	const start = holderId ? memberIds.indexOf(holderId) : -1;
	if (!holderId || start < 0 || memberIds.length < 2 || chores.length < 2) return null;
	if (chores.some((chore) => chore.assignedMemberId !== holderId || chore.unsent)) return null;
	const dueAt = (chore: T) => parseTimestamp(chore.nextDueAt) ?? now;
	let turn = start;
	const changes: { chore: T; assignedMemberId: string }[] = [];
	for (const chore of [...chores].sort((a, b) => dueAt(a) - dueAt(b))) {
		// An overdue chore is judged on today, as the plan does.
		const at = toDayKey(chore.nextDueAt, zone) ? Math.max(dueAt(chore), now) : now;
		const picked = memberAtTurn(memberIds, turn, absences, zone, at);
		if (!picked) continue;
		turn = picked.next;
		if (picked.id !== holderId) changes.push({ chore, assignedMemberId: picked.id });
	}
	return changes.length > 0 ? { holderId, changes } : null;
}
