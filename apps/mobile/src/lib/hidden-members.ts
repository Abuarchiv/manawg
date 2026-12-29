import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { Announcement } from '@/features/announcements/components/announcement-types';
import type { Chore } from '@/features/chores/components/chore-types';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import type { Expense } from '@/features/expenses/expense-types';
import { useT } from '~/lib/i18n';
import { useFlat } from '~/lib/session';

/**
 * Whose texts this phone does not show, for each member who has hidden somebody here: the next
 * person to sign in on the phone starts with their own list. It never leaves the phone.
 */
const HIDDEN_KEY = 'manawg:hidden-members';

const NOBODY: ReadonlySet<string> = new Set();

let lists: ReadonlyMap<string, ReadonlySet<string>> = new Map();
const listeners = new Set<() => void>();

function apply(next: ReadonlyMap<string, ReadonlySet<string>>) {
	lists = next;
	for (const listener of listeners) listener();
}

const loaded = AsyncStorage.getItem(HIDDEN_KEY)
	.then((stored) => {
		const saved: Record<string, string[]> = JSON.parse(stored ?? '{}');
		apply(new Map(Object.entries(saved).map(([viewer, ids]) => [viewer, new Set(ids)])));
	})
	.catch(() => {});

async function change(edit: (next: Map<string, ReadonlySet<string>>) => void) {
	// A tap before the lists are read must not overwrite them.
	await loaded;
	const next = new Map(lists);
	edit(next);
	apply(next);
	const saved = Object.fromEntries([...next].map(([viewer, ids]) => [viewer, [...ids]]));
	await AsyncStorage.setItem(HIDDEN_KEY, JSON.stringify(saved)).catch(() => {});
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/** Drops the lists of an account that is gone, by its members in the flats. */
export function forgetHiddenMembers(viewers: readonly string[]): void {
	void change((next) => {
		for (const viewer of viewers) next.delete(viewer);
	});
}

/** The members whose texts are replaced for the signed-in one, and the way to change that. */
export function useHiddenMembers() {
	const viewer = useFlat().memberId;
	return {
		hidden: useSyncExternalStore(subscribe, () => lists.get(viewer) ?? NOBODY),
		hide: (id: string) =>
			void change((next) => next.set(viewer, new Set(next.get(viewer)).add(id))),
		show: (id: string) =>
			void change((next) =>
				next.set(viewer, new Set([...(next.get(viewer) ?? [])].filter((other) => other !== id))),
			),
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
