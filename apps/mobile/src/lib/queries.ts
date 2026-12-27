import { focusManager, QueryClient, useQuery } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import type { FeedActivityItem } from '@/composition/activity-types';
import type { TodayImportantInput } from '@/composition/dashboard-today';
import type { ChoreListResponse } from '@/features/chores/components/chore-types';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { ApiError, api } from '~/lib/api';
import { type Flat, useFlat } from '~/lib/session';

export type Member = {
	id: string;
	name: string;
	color: string | null;
	active: boolean;
	isAdmin: boolean;
};

/** The part of the dashboard answer the start tab shows; the server type would pull in its database code. */
export type Dashboard = Omit<
	TodayImportantInput,
	'shareCode' | 'currentMemberId' | 'now' | 'locale'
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

export function flatKey(flat: Flat, resource: string) {
	return ['flat', flat.code, resource] as const;
}

export function flatPath(flat: Flat, resource: string): string {
	return `/api/wg/${encodeURIComponent(flat.code)}/${resource}`;
}

function useFlatQuery<T>(resource: string, enabled = true) {
	const flat = useFlat();
	return useQuery({
		queryKey: flatKey(flat, resource),
		queryFn: () => api<T>(flatPath(flat, resource), { memberId: flat.memberId }),
		refetchInterval: REFRESH_INTERVAL_MS,
		enabled,
	});
}

export const useDashboard = () => useFlatQuery<Dashboard>('dashboard');
export const useShopping = (enabled = true) =>
	useFlatQuery<{ items: ShoppingItem[] }>('shopping', enabled);
export const useChores = () => useFlatQuery<ChoreListResponse>('chores');
export const useExpenses = () => useFlatQuery<ExpensesResponse>('expenses');
export const useMembers = () =>
	useFlatQuery<{ members: Member[]; viewerIsAdmin: boolean }>('members');
