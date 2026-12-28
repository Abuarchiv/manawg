/**
 * Wraps the loader of a lazily loaded part. Without a connection the import fails, and a closed
 * sheet nobody asked for would take the whole page into the error boundary. The part stays absent
 * instead and loads once the connection is back.
 */
export function whenOnline<T>(load: () => Promise<T>): () => Promise<T> {
	return async function attempt(): Promise<T> {
		try {
			return await load();
		} catch (error) {
			if (typeof window === 'undefined' || navigator.onLine !== false) throw error;
			await new Promise((resolve) => {
				window.addEventListener('online', resolve, { once: true });
			});
			return attempt();
		}
	};
}
