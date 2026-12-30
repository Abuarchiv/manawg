import type { RecurringExpense } from '@/features/expenses/expense-types';
import {
	type MissingTemplate,
	missingKey,
	templatesMissingPeople,
} from '@/features/expenses/recurring-missing';
import {
	type RecurringCandidate,
	suggestRecurringExpense,
} from '@/features/expenses/recurring-suggestion';
import { memberSets } from '~/lib/member-sets';
import { useExpenses, useMembers, useRecurring } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useToday } from '~/lib/use-today';

/** The hints a member has put away. A phone that has not read them yet shows none. */
const putAway = memberSets('manawg:recurring-hints');

export const forgetRecurringHints = putAway.forget;

/** The fixed costs that leave out somebody who moved in later, for whoever may change them. */
export function useLeftOut(): {
	entries: MissingTemplate<RecurringExpense>[];
	leaveAsIs: () => void;
} {
	const { memberId } = useFlat();
	const away = putAway.useSet(memberId);
	const items = useRecurring().data?.recurringExpenses;
	const flat = useMembers().data;
	const entries =
		away === null || !items || !flat
			? []
			: templatesMissingPeople(
					items,
					flat.members,
					{ memberId, isAdmin: flat.viewerIsAdmin === true },
					away,
				);
	return {
		entries,
		leaveAsIs: () =>
			void putAway.add(
				memberId,
				entries.flatMap(({ template, missing }) =>
					missing.map((id) => missingKey(template.id, id)),
				),
			),
	};
}

/** An expense the signed-in person enters every month, as the values of a fixed cost. */
export function useRecurringSuggestion(): {
	found: RecurringCandidate | null;
	dismiss: () => void;
} {
	const { memberId, currency, timeZone } = useFlat();
	const away = putAway.useSet(memberId);
	const expenses = useExpenses().data?.expenses;
	const templates = useRecurring().data?.recurringExpenses;
	const members = useMembers().data?.members;
	const now = new Date(useToday());
	const found =
		away === null || !expenses || !templates || !members
			? null
			: suggestRecurringExpense({
					expenses,
					templates,
					members,
					memberId,
					currency,
					timeZone,
					...(away ? { dismissed: away } : {}),
					now,
				});
	return { found, dismiss: () => void (found && putAway.add(memberId, [found.key])) };
}
