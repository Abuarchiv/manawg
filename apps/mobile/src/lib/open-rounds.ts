import type { TodayImportantItem } from '@/composition/dashboard-today';
import type { Chore } from '@/features/chores/components/chore-types';

/**
 * Leaves out the chores whose round is over. The plan knows of a finished round before the
 * dashboard is read again; until then its old row would tick off the next round, which is
 * somebody else's.
 */
export function openRounds(
	items: readonly TodayImportantItem[],
	plan: readonly Pick<Chore, 'id' | 'nextDueAt' | 'assignedMemberId'>[],
): TodayImportantItem[] {
	return items.filter((item) => {
		const chore = plan.find(({ id }) => item.kind === 'chore' && id === item.entityId);
		return (
			!chore ||
			(chore.nextDueAt === item.expectedNextDueAt &&
				chore.assignedMemberId === item.expectedAssignedMemberId)
		);
	});
}
