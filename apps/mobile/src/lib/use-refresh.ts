import { useCallback, useState } from 'react';

/** Pull to refresh: the spinner belongs to the gesture, not to background refreshes. */
export function useRefresh(queries: { refetch: () => Promise<unknown> }[]) {
	const [refreshing, setRefreshing] = useState(false);
	const onRefresh = useCallback(async () => {
		setRefreshing(true);
		try {
			await Promise.all(queries.map((query) => query.refetch()));
		} finally {
			setRefreshing(false);
		}
	}, [queries]);
	return { refreshing, onRefresh };
}

/**
 * The error a page shows. Every new attempt clears it in a query that has no data yet, so without
 * a connection the message would give way to the skeleton and come back every 30 seconds.
 */
export function useLoadFailure(queries: { data: unknown; error: Error | null }[]) {
	const [last, setLast] = useState<Error>();
	const error =
		queries.find((query) => query.error)?.error ??
		(queries.some((query) => query.data === undefined) ? last : undefined);
	if (error !== last) setLast(error);
	return error;
}
