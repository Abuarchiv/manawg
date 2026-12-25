import type { NotificationMessage, PushT } from './notifications';

export function shoppingAddedMessage(
	t: PushT,
	names: { actorName: string; wgName: string },
	payload: Record<string, unknown>,
): NotificationMessage {
	const title = t('shoppingAdded.title');
	// A burst of adds by one member shows its running count instead of the last item.
	const count = typeof payload.addedCount === 'number' ? payload.addedCount : 1;
	if (count > 1) {
		const body = t('shoppingAdded.bodyMany', { actorName: names.actorName, count });
		return { title, body, urlPath: '/shopping' };
	}
	const value = (raw: unknown) => (typeof raw === 'string' ? raw.trim() : '');
	const id = value(payload.shoppingItemId);
	return {
		title,
		body: t('shoppingAdded.body', {
			...names,
			title: value(payload.title) || t('fallback.shoppingItem'),
		}),
		urlPath: id ? `/shopping?highlight=${encodeURIComponent(id)}` : '/shopping',
	};
}

/** "I am going shopping": how much is on the list, and the question whether something is missing. */
export function shoppingTripMessage(
	t: PushT,
	actorName: string,
	payload: Record<string, unknown>,
): NotificationMessage {
	const count = typeof payload.count === 'number' ? payload.count : 1;
	return {
		title: t('shoppingTrip.title'),
		body: t('shoppingTrip.body', { actorName, count }),
		urlPath: '/shopping',
	};
}
