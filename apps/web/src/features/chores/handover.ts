import { toBerlinDayKey } from '@/core/utils/berlin-day';
import { parseTimestamp } from '@/core/utils/time';
import { type AbsenceInput, getAbsentMemberIds } from '@/features/chores/absence';
import { chooseNextAvailableMember } from '@/features/chores/chore-fairness';
import type { Chore } from '@/features/chores/components/chore-types';

type Period = Pick<AbsenceInput, 'startDate' | 'endDate'>;

/** Whether the chore falls due on one of the Berlin days of the absence. */
export function isDueWithin(nextDueAt: string, period: Period): boolean {
	const day = toBerlinDayKey(nextDueAt);
	return (
		day !== '' &&
		toBerlinDayKey(period.startDate) <= day &&
		day <= toBerlinDayKey(period.endDate)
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
}: {
	chores: T[];
	memberId: string;
	period: Period;
	members: Array<{ id: string; name: string }>;
	absences: Array<Pick<AbsenceInput, 'memberId' | 'startDate' | 'endDate'>>;
}): Handover<T>[] {
	const dueAt = (chore: T) => parseTimestamp(chore.nextDueAt) ?? 0;
	const due = chores
		.filter(
			(chore) =>
				chore.assignedMemberId === memberId &&
				!chore.unsent &&
				isDueWithin(chore.nextDueAt, period),
		)
		.sort((a, b) => dueAt(a) - dueAt(b));
	let snapshot = chores;
	const plan: Handover<T>[] = [];
	for (const chore of due) {
		const toMemberId = chooseNextAvailableMember({
			members,
			currentMemberId: memberId,
			absentMemberIds: [memberId, ...getAbsentMemberIds(absences, dueAt(chore))],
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
