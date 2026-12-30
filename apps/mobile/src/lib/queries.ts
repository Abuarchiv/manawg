import { focusManager, QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import type { FeedActivityItem } from '@/composition/activity-types';
import type { TodayImportantInput } from '@/composition/dashboard-today';
import type { ChoreListResponse } from '@/features/chores/components/chore-types';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { ApiError, api } from '~/lib/api';
import { useShownChore, useShownExpense, useShownText } from '~/lib/hidden-members';
import { type Flat, useFlat } from '~/lib/session';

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
export const useShopping = (enabled = true) =>
	useFlatQuery<{ items: ShoppingItem[] }>('shopping', { enabled });

/** The plan as it is to be shown; the cache keeps the texts of hidden members as they are. */
export function useChores() {
	const shown = useShownChore();
	return useFlatQuery<ChoreListResponse>('chores', {
		select: (data) => ({ ...data, chores: data.chores.map(shown) }),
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
