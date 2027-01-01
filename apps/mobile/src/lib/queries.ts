import { focusManager, QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import type { FeedActivityItem } from '@/composition/activity-types';
import type { TodayImportantInput } from '@/composition/dashboard-today';
import type { Announcement } from '@/features/announcements/components/announcement-types';
import type { ChatUnreadCountResponse } from '@/features/chat/chat-unread-count';
import { getAbsentAssigneeChoreIds } from '@/features/chores/absence';
import type {
	AbsenceListResponse,
	ChoreListResponse,
	PlanChore,
} from '@/features/chores/components/chore-types';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { ApiError, api, errorCode } from '~/lib/api';
import {
	useHiddenMembers,
	useShownChore,
	useShownEvent,
	useShownExpense,
	useShownPost,
	useShownText,
} from '~/lib/hidden-members';
import { type Flat, useFlat } from '~/lib/session';
import { useShoppingOutbox } from '~/lib/shopping-outbox';
import { withWaiting } from '~/lib/shopping-waiting';
import { useToday } from '~/lib/use-today';

export type Member = {
	id: string;
	name: string;
	color: string | null;
	active: boolean;
	isAdmin: boolean;
	joinedAt?: string;
};

/** The part of the dashboard answer the start tab shows; the server type would pull in its database code. */
export type Dashboard = Omit<
	TodayImportantInput,
	'shareCode' | 'currentMemberId' | 'now' | 'locale' | 'timeZone'
> & {
	activity: FeedActivityItem[];
	/** What the flat has started with. */
	setup?: { choreCount: number; hasExpense: boolean; hasShoppingItem: boolean };
};

/** Refresh interval of the visible screen, so entries from flatmates show up by themselves. */
const REFRESH_INTERVAL_MS = 30_000;

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 5_000,
			// A 4xx answer stays the same on a retry.
			retry: (count, error) =>
				count < 2 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
		},
	},
});

// A flat that is not open keeps its lists: there may be no connection when it is opened again.
queryClient.setQueryDefaults(['flat'], { gcTime: Number.POSITIVE_INFINITY });

if (Platform.OS !== 'web') {
	AppState.addEventListener('change', (status) => focusManager.setFocused(status === 'active'));
}

export function flatKey(flat: Pick<Flat, 'code'>, resource: string) {
	return ['flat', flat.code, resource] as const;
}

export function flatPath(flat: Flat, resource: string): string {
	return `/api/wg/${encodeURIComponent(flat.code)}/${resource}`;
}

function useFlatQuery<T>(
	resource: string,
	{ enabled = true, select }: { enabled?: boolean; select?: (data: T) => T } = {},
) {
	const flat = useFlat();
	const client = useQueryClient();
	// All tabs are built at the start, and the expenses are the whole history of the flat.
	const focused = useIsFocused();
	const { code } = flat;
	useEffect(() => {
		if (!focused || !enabled) return;
		const queryKey = flatKey({ code }, resource);
		const loadedAt = client.getQueryState(queryKey)?.dataUpdatedAt ?? 0;
		if (Date.now() - loadedAt < REFRESH_INTERVAL_MS) return;
		void client.refetchQueries({ queryKey, exact: true }, { cancelRefetch: false });
	}, [focused, enabled, client, code, resource]);
	return useQuery({
		queryKey: flatKey(flat, resource),
		queryFn: () => api<T>(flatPath(flat, resource), { memberId: flat.memberId }),
		refetchInterval: focused ? REFRESH_INTERVAL_MS : false,
		enabled,
		...(select ? { select } : {}),
	});
}

export const useDashboard = () => useFlatQuery<Dashboard>('dashboard');

/** The list with the changes of this phone that are still on their way to the server. */
export function useShopping(enabled = true) {
	const { waiting } = useShoppingOutbox(useFlat().memberId);
	return useFlatQuery<{ items: ShoppingItem[] }>('shopping', {
		enabled,
		select: (data) => ({ ...data, items: withWaiting(data.items, waiting) }),
	});
}

/** Who is away now or later, whoever leaves first on top, like `useChores`. */
export function useAbsences() {
	const shown = useShownText();
	return useFlatQuery<AbsenceListResponse>('absences', {
		select: (data) => ({
			absences: data.absences.map((absence) => ({
				...absence,
				reason: absence.reason && shown(absence.memberId, absence.reason),
			})),
		}),
	});
}

/**
 * The plan as it is to be shown; the cache keeps the texts of hidden members as they are. The server
 * leaves it to the apps to tell whose person is away when the chore falls due.
 */
export function useChores() {
	const shown = useShownChore();
	const absences = useAbsences().data?.absences ?? [];
	const today = useToday();
	const { timeZone } = useFlat();
	return useFlatQuery<Omit<ChoreListResponse, 'chores'> & { chores: PlanChore[] }>('chores', {
		select: (data) => {
			const away = getAbsentAssigneeChoreIds(data.chores, absences, timeZone, today);
			return {
				...data,
				chores: data.chores.map((chore) => ({
					...shown(chore),
					assigneeAbsent: away.has(chore.id),
				})),
			};
		},
	});
}

/** The expenses as they are to be shown, like `useChores`. */
export function useExpenses(enabled = true) {
	const shown = useShownExpense();
	return useFlatQuery<ExpensesResponse>('expenses', {
		enabled,
		select: (data) => ({ ...data, expenses: data.expenses.map(shown) }),
	});
}

export type Board = { announcements: Announcement[] };

/**
 * The noticeboard, like `useChores`: pinned posts first, then the newest. A request to swap a chore
 * names it, so it stays covered with the chore, and until the plan tells who wrote that.
 */
export function useBoard() {
	const shown = useShownPost();
	const cover = useShownText();
	const [anyHidden] = useHiddenMembers().hidden;
	const plan = useChores().data?.chores;
	const authorOfChore = (path: string | null | undefined) =>
		plan ? plan.find(({ id }) => path?.endsWith(`=${id}`))?.authorMemberId : anyHidden;
	return useFlatQuery<Board>('announcements', {
		select: (data) => ({
			...data,
			announcements: data.announcements
				.map(shown)
				.map((post) =>
					post.source === 'chore_swap'
						? { ...post, content: cover(authorOfChore(post.sourcePath), post.content) }
						: post,
				),
		}),
	});
}

export type Events = { events: CalendarEvent[] };

/** The events of a stretch of time, a series once with its rule, like `useChores`. */
export function useEvents(from: string, to: string) {
	const flat = useFlat();
	const shown = useShownEvent();
	// The start page and the plan both stay mounted; only the one in view asks for news.
	const focused = useIsFocused();
	return useQuery({
		queryKey: [...flatKey(flat, 'events'), from, to],
		queryFn: () =>
			api<Events>(
				flatPath(flat, `events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
				{ memberId: flat.memberId },
			),
		refetchInterval: focused ? REFRESH_INTERVAL_MS : false,
		select: (data: Events) => ({ ...data, events: data.events.map(shown) }),
		// The month turned to shows what is known of it, such as a series, until its answer is there.
		placeholderData: (previous, query) => (query?.queryKey[1] === flat.code ? previous : undefined),
	});
}

/** One event, null once it is gone; what a list knows of it shows until the answer is there. */
export function useEvent(id: string) {
	const flat = useFlat();
	const shown = useShownEvent();
	const client = useQueryClient();
	const key = flatKey(flat, 'events');
	return useQuery({
		queryKey: [...key, id],
		queryFn: async (): Promise<{ event: CalendarEvent | null }> => {
			try {
				return await api<{ event: CalendarEvent }>(flatPath(flat, `events/${id}`), {
					memberId: flat.memberId,
				});
			} catch (error) {
				if (errorCode(error) === 'event_not_found') return { event: null };
				throw error;
			}
		},
		refetchInterval: REFRESH_INTERVAL_MS,
		select: ({ event }) => ({ event: event && shown(event) }),
		placeholderData: () => {
			const event = client
				.getQueriesData<Partial<Events>>({ queryKey: key })
				.flatMap(([, data]) => data?.events ?? [])
				.find((item) => item.id === id);
			return event && { event };
		},
	});
}
export type RecurringResponse = { recurringExpenses: RecurringExpense[] };

/** What the flat pays again and again, the next booking first. */
export function useRecurring() {
	const shown = useShownText();
	return useFlatQuery<RecurringResponse>('recurring-expenses', {
		select: (data) => ({
			recurringExpenses: data.recurringExpenses.map((item) => ({
				...item,
				description: shown(item.createdByMemberId, item.description),
			})),
		}),
	});
}

/** The same with the texts of hidden members: to compare them with others, never to show them. */
export const useRecurringAsEntered = () => useFlatQuery<RecurringResponse>('recurring-expenses');

export const useMembers = () =>
	useFlatQuery<{ members: Member[]; viewerIsAdmin: boolean }>('members');

export const CHAT_UNREAD = 'chat/unread-count';
export const useChatUnread = () => useFlatQuery<ChatUnreadCountResponse>(CHAT_UNREAD);
