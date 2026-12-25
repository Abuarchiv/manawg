import type { NotificationMessage, PushT } from './notifications';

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
