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
