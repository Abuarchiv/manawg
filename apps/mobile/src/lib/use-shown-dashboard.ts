import { useHiddenMembers, useShownText } from '~/lib/hidden-members';
import { type Dashboard, useShopping } from '~/lib/queries';

/**
 * The dashboard without the texts of hidden members. Its shopping names come without the person
 * who added them, so the list itself is read to tell; until it is there, all of them stay covered.
 */
export function useShownDashboard(dashboard: Dashboard | undefined): Dashboard | undefined {
	const { hidden } = useHiddenMembers();
	const shown = useShownText();
	const hiding = hidden.size > 0;
	const { data: shopping } = useShopping(hiding);
	if (!dashboard || !hiding) return dashboard;

	const authors = new Map<string, string>();
	for (const { addedByMemberId, name, quantity } of shopping?.items ?? []) {
		if (!hidden.has(addedByMemberId)) continue;
		authors.set(name, addedByMemberId);
		// The dashboard writes the quantity behind the name of an open item.
		authors.set(`${name} (${quantity})`, addedByMemberId);
	}
	const [anyHidden] = hidden;
	const item = (name: string) => shown(shopping ? authors.get(name) : anyHidden, name);
	return {
		...dashboard,
		openShoppingTop: dashboard.openShoppingTop.map(item),
		myOpenAnnouncements: dashboard.myOpenAnnouncements.map((post) => ({
			...post,
			content: shown(post.authorMemberId, post.content),
		})),
		...(dashboard.dueRecurringExpenses && {
			dueRecurringExpenses: dashboard.dueRecurringExpenses.map((bill) => ({
				...bill,
				description: shown(bill.authorMemberId, bill.description),
			})),
		}),
		// Whoever did a chore did not have to name it, so its title stays.
		activity: dashboard.activity.map((entry) => {
			if (!entry.subject || entry.kind === 'chore') return entry;
			const subject =
				entry.kind === 'shopping'
					? item(entry.subject)
					: shown(entry.authorMemberId ?? entry.memberId, entry.subject);
			return { ...entry, subject };
		}),
	};
}
