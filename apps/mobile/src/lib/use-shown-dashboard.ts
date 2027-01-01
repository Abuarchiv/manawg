import { useHiddenMembers, useShownText } from '~/lib/hidden-members';
import { type Dashboard, useBoard, useChores, useShopping } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useShoppingOutbox } from '~/lib/shopping-outbox';

/**
 * The dashboard without the texts of hidden members. Its shopping names and chores come without the
 * person who wrote them, so the lists themselves are read to tell; until those are there, all of
 * them stay covered.
 */
export function useShownDashboard(answer: Dashboard | undefined): Dashboard | undefined {
	const { hidden } = useHiddenMembers();
	const shown = useShownText();
	const hiding = hidden.size > 0;
	const sending = useShoppingOutbox(useFlat().memberId).waiting.length > 0;
	const { data: shopping } = useShopping(hiding || sending);
	const { data: plan } = useChores();
	const { data: board } = useBoard();
	// What this phone has ticked or added is not in the server's answer until it was sent.
	const open = sending
		? shopping?.items
				.filter((item) => !item.boughtAt)
				.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
		: undefined;
	const dashboard =
		answer && open
			? {
					...answer,
					openShoppingCount: open.length,
					// As the server writes it: the amount only where one item stands alone.
					openShoppingTop: open.map(({ name, quantity }) =>
						quantity && open.length === 1 ? `${name} (${quantity})` : name,
					),
				}
			: answer;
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
	const titles = new Map(plan?.chores.map((chore) => [chore.id, chore.title]));
	const posts = new Map(board?.announcements.map((post) => [post.id, post.content]));
	const dueChores = dashboard.dueChores.map((chore) => ({
		...chore,
		title: titles.get(chore.id) ?? shown(plan ? null : anyHidden, chore.title),
	}));
	// What has been done is told by its title alone.
	const covered = new Set(
		dashboard.dueChores.flatMap(({ title }, index) =>
			dueChores[index]?.title === title ? [] : [title],
		),
	);
	return {
		...dashboard,
		dueChores,
		openShoppingTop: dashboard.openShoppingTop.map(item),
		myOpenAnnouncements: dashboard.myOpenAnnouncements.map((post) => ({
			...post,
			content: posts.get(post.id) ?? shown(board ? post.authorMemberId : anyHidden, post.content),
		})),
		...(dashboard.dueRecurringExpenses && {
			dueRecurringExpenses: dashboard.dueRecurringExpenses.map((bill) => ({
				...bill,
				description: shown(bill.authorMemberId, bill.description),
			})),
		}),
		activity: dashboard.activity.map((entry) => {
			if (!entry.subject) return entry;
			const subject =
				entry.kind === 'shopping'
					? item(entry.subject)
					: entry.kind === 'chore'
						? shown(covered.has(entry.subject) ? anyHidden : null, entry.subject)
						: shown(entry.authorMemberId ?? entry.memberId, entry.subject);
			return { ...entry, subject };
		}),
	};
}
