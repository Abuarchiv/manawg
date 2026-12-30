import type { Announcement } from '@/features/announcements/components/announcement-types';
import type { Chore } from '@/features/chores/components/chore-types';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import type { Expense } from '@/features/expenses/expense-types';
import { useT } from '~/lib/i18n';
import { memberSets } from '~/lib/member-sets';
import { useFlat } from '~/lib/session';

/** Whose texts this phone does not show, for each member who has hidden somebody here. */
const sets = memberSets('manawg:hidden-members');

export const forgetHiddenMembers = sets.forget;

const NOBODY: ReadonlySet<string> = new Set();

/** The members whose texts are replaced for the signed-in one, and the way to change that. */
export function useHiddenMembers() {
	const viewer = useFlat().memberId;
	return {
		hidden: sets.useSet(viewer) ?? NOBODY,
		hide: (id: string) => void sets.add(viewer, [id]),
		show: (id: string) => void sets.remove(viewer, id),
	};
}

/**
 * The text to show for an entry: its own, or "Hidden" when it comes from a hidden member. Amounts,
 * dates and names stay, or the balances could not be followed any more.
 */
export function useShownText(): (memberId: string | null | undefined, text: string) => string {
	const t = useT();
	const { hidden } = useHiddenMembers();
	return (memberId, text) => (memberId && hidden.has(memberId) ? t('native.hidden') : text);
}

/** A post as it is to be shown: of a hidden member neither words nor picture, in the replies too. */
export function useShownPost(): (post: Announcement) => Announcement {
	const shown = useShownText();
	const { hidden } = useHiddenMembers();
	return (post) => ({
		...post,
		content: shown(post.authorMemberId, post.content),
		imageUrl: hidden.has(post.authorMemberId) ? null : post.imageUrl,
		comments: post.comments.map((reply) => ({
			...reply,
			content: shown(reply.memberId, reply.content),
		})),
	});
}

/** A chore as it is to be shown: one of a hidden member keeps its day and person, but not its title. */
export function useShownChore(): (chore: Chore) => Chore {
	const shown = useShownText();
	return (chore) => ({ ...chore, title: shown(chore.authorMemberId, chore.title) });
}

/** The same for an event: its day and time stay, its title, place and note do not. */
export function useShownEvent(): (event: CalendarEvent) => CalendarEvent {
	const t = useT();
	const { hidden } = useHiddenMembers();
	return (event) =>
		event.createdByMemberId && hidden.has(event.createdByMemberId)
			? { ...event, title: t('native.hidden'), location: null, description: null }
			: event;
}

/** The same for an expense; where nobody knows who entered it, it counts as the payer's. */
export function useShownExpense(): (expense: Expense) => Expense {
	const shown = useShownText();
	return (expense) => ({
		...expense,
		description: shown(expense.authorMemberId ?? expense.paidByMemberId, expense.description),
	});
}
