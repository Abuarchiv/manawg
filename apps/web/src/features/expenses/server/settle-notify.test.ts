import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

type Sent = {
	payload: Record<string, unknown>;
	targetMemberIds: string[];
	excludeMemberId: string;
};
const sent: Sent[] = [];
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: {
		dispatchNotificationSafely: async (input: Sent) => {
			sent.push(input);
			return { warning: null };
		},
	},
});

const { notifySettlement } = await import('./settle-notify');

test('a settlement tells the other party, and only a cash payment is called one', async () => {
	const settlement = {
		wg: { id: 'wg-1', name: 'WG', shareCode: 'ABC' },
		actor: { memberId: 'ben', name: 'Ben' },
		otherMemberId: 'mina',
		amountCents: 1250,
		currency: 'EUR',
		direction: 'paid' as const,
	};
	await notifySettlement(settlement);
	await notifySettlement({ ...settlement, cash: true });

	assert.deepEqual(
		sent.map(({ payload, targetMemberIds, excludeMemberId }) => [
			payload.actorName,
			payload.amountCents,
			payload.cash,
			targetMemberIds,
			excludeMemberId,
		]),
		[
			['Ben', 1250, false, ['mina'], 'ben'],
			['Ben', 1250, true, ['mina'], 'ben'],
		],
	);
});
