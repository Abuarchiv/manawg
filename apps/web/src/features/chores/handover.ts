import { toDayKey } from '@/core/utils/flat-day';
import { parseTimestamp } from '@/core/utils/time';
import { type AbsenceInput, getAbsentMemberIds } from '@/features/chores/absence';
import { chooseNextAvailableMember } from '@/features/chores/chore-fairness';
import type { Chore } from '@/features/chores/components/chore-types';

type Period = Pick<AbsenceInput, 'startDate' | 'endDate'>;

/** Whether the chore falls due on one of the days of the absence. */
export function isDueWithin(nextDueAt: string, period: Period, zone: string): boolean {
	const day = toDayKey(nextDueAt, zone);
	return (
		day !== '' && toDayKey(period.startDate, zone) <= day && day <= toDayKey(period.endDate, zone)
	);
}

export interface Handover<T> {
	chore: T;
	toMemberId: string;
}

/**
 * Who would take each of the member's chores that fall into their absence, picked as the rotation
 * does it: by the load after the chores handed over before, skipping whoever is away that day.
 * A chore nobody can take is left out.
 */
export function planHandover<
	T extends Pick<
		Chore,
		'id' | 'assignedMemberId' | 'nextDueAt' | 'openGapCountForAssignee' | 'unsent'
	>,
>({
	chores,
	memberId,
	period,
	members,
	absences,
	zone,
}: {
	chores: T[];
	memberId: string;
	period: Period;
	members: Array<{ id: string; name: string }>;
	absences: Array<Pick<AbsenceInput, 'memberId' | 'startDate' | 'endDate'>>;
	zone: string;
}): Handover<T>[] {
	const dueAt = (chore: T) => parseTimestamp(chore.nextDueAt) ?? 0;
	const due = chores
		.filter(
			(chore) =>
				chore.assignedMemberId === memberId &&
				!chore.unsent &&
				isDueWithin(chore.nextDueAt, period, zone),
		)
		.sort((a, b) => dueAt(a) - dueAt(b));
	let snapshot = chores;
	const plan: Handover<T>[] = [];
	for (const chore of due) {
		const toMemberId = chooseNextAvailableMember({
			timeZone: zone,
			members,
			currentMemberId: memberId,
			absentMemberIds: [memberId, ...getAbsentMemberIds(absences, zone, dueAt(chore))],
			chores: snapshot,
		});
		if (!toMemberId || toMemberId === memberId) continue;
		plan.push({ chore, toMemberId });
		snapshot = snapshot.map((item) =>
			item.id === chore.id
				? { ...item, assignedMemberId: toMemberId, openGapCountForAssignee: 0 }
				: item,
		);
	}
	return plan;
}
