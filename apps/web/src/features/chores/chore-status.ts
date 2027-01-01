import { calendarDayDistance as dayDistance } from '@/core/utils/flat-day';
import { parseTimestamp } from '@/core/utils/time';
import type { Message } from '@/shared/i18n/message';

/** What the confirm step of a chore asks for: a plain completion or a late one. */
export type ChoreAction = 'complete' | 'catchUp';

type ChoreStatusState = 'planned' | 'due' | 'overdue' | 'unknown';

interface ChoreStatus {
	state: ChoreStatusState;
	label: Message;
	action: ChoreAction;
	overdueDays: number;
	escalated: boolean;
}

interface ChoreHealthInput {
	nextDueAt: string;
}

interface ChorePlanHealth {
	gaps: number;
	dueToday: number;
}

export function calendarDayDistance(iso: string, now: number, zone: string): number | null {
	const dueAt = parseTimestamp(iso);
	return dueAt === null ? null : dayDistance(new Date(now), new Date(dueAt), zone);
}

export function getChoreStatus(iso: string, zone: string, now = Date.now()): ChoreStatus {
	const diffDays = calendarDayDistance(iso, now, zone);
	if (diffDays === null) {
		return {
			state: 'unknown',
			label: { key: 'chores.status.unknown' },
			action: 'complete',
			overdueDays: 0,
			escalated: false,
		};
	}

	if (diffDays < 0) {
		const overdueDays = Math.abs(diffDays);
		const escalated = overdueDays >= 2;
		return {
			state: 'overdue',
			label: { key: 'chores.status.overdue', values: { days: overdueDays } },
			action: 'catchUp',
			overdueDays,
			escalated,
		};
	}

	if (diffDays === 0) {
		return {
			state: 'due',
			label: { key: 'chores.status.dueToday' },
			action: 'complete',
			overdueDays: 0,
			escalated: false,
		};
	}

	return {
		state: 'planned',
		label:
			diffDays === 1
				? { key: 'chores.status.tomorrow' }
				: { key: 'chores.status.inDays', values: { days: diffDays } },
		action: 'complete',
		overdueDays: 0,
		escalated: false,
	};
}

export function getChorePlanHealth(
	items: ChoreHealthInput[],
	zone: string,
	now = Date.now(),
): ChorePlanHealth {
	const statuses = items.map((item) => getChoreStatus(item.nextDueAt, zone, now));
	return {
		gaps: statuses.filter((status) => status.state === 'overdue').length,
		dueToday: statuses.filter((status) => status.state === 'due').length,
	};
}

/** Nobody is on it: no assignee, one who is away, or a flatmate's day that already passed. */
export function needsSomeone(
	chore: { assignedMemberId: string | null; nextDueAt: string; assigneeAbsent?: boolean },
	currentMemberId: string,
	zone: string,
	now = Date.now(),
): boolean {
	return (
		chore.assignedMemberId !== currentMemberId &&
		(!chore.assignedMemberId ||
			Boolean(chore.assigneeAbsent) ||
			getChoreStatus(chore.nextDueAt, zone, now).state === 'overdue')
	);
}

export type ChoreGroupKey = 'today' | 'overdue' | 'next';

const GROUP_KEYS: ChoreGroupKey[] = ['today', 'overdue', 'next'];

function getChoreGroup(nextDueAt: string, now: number, zone: string): ChoreGroupKey {
	const days = calendarDayDistance(nextDueAt, now, zone);
	if (days === 0) return 'today';
	return days !== null && days < 0 ? 'overdue' : 'next';
}

/**
 * Sorted by due date, what is due now with the own chores first; empty groups are dropped. Chores
 * of one day keep the order of the server, wherever they stand in the list handed in.
 */
export function groupChoresForPlan<
	T extends {
		id?: string;
		createdAt?: string | undefined;
		assignedMemberId: string | null;
		nextDueAt: string;
	},
>(
	chores: T[],
	currentMemberId: string,
	zone: string,
	now = Date.now(),
): { key: ChoreGroupKey; chores: T[] }[] {
	const dueAt = (chore: T) => parseTimestamp(chore.nextDueAt) ?? Number.POSITIVE_INFINITY;
	const others = (chore: T) => (chore.assignedMemberId === currentMemberId ? 0 : 1);
	const age = ({ createdAt = '', id = '' }: T) => `${createdAt} ${id}`;
	const sorted = [...chores].sort(
		(a, b) => dueAt(a) - dueAt(b) || (age(a) < age(b) ? -1 : Number(age(a) > age(b))),
	);
	return GROUP_KEYS.map((key) => {
		const group = sorted.filter((chore) => getChoreGroup(chore.nextDueAt, now, zone) === key);
		return {
			key,
			chores:
				key === 'today' || key === 'overdue' ? group.sort((a, b) => others(a) - others(b)) : group,
		};
	}).filter((group) => group.chores.length > 0);
}

/** Trigger wording: Start and cleaning plan use the same labels. */
export function completeTriggerLabel(title: string, action: ChoreAction): Message {
	return {
		key:
			action === 'catchUp'
				? 'chores.completeDialog.trigger.catchUp'
				: 'chores.completeDialog.trigger.complete',
		values: { title },
	};
}
