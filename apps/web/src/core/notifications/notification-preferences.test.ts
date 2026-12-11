import assert from 'node:assert/strict';
import test from 'node:test';
import {
	CHAT_NOTIFY_LEVELS,
	chatLevelAllows,
	chatLevelFromColumns,
	chatLevelToColumns,
	isQuietHoursActive,
} from './notification-preferences';
import { notificationPriorityForEvent } from './notifications';

test('urgent events break through quiet hours', () => {
	for (const event of ['chore.due', 'event.upcoming', 'event.today'] as const) {
		assert.equal(notificationPriorityForEvent(event), 'urgent');
	}
	for (const event of ['expense.reminder', 'chat.message'] as const) {
		assert.equal(notificationPriorityForEvent(event), 'normal');
	}
	assert.equal(isQuietHoursActive(23, 22, 7), true);
});

test('the stored on/off chat switch maps to the chat levels and back', () => {
	assert.equal(chatLevelFromColumns({ notifyChat: true, notifyChatMentionsOnly: false }), 'all');
	assert.equal(chatLevelFromColumns({ notifyChat: false, notifyChatMentionsOnly: false }), 'off');
	assert.equal(
		chatLevelFromColumns({ notifyChat: true, notifyChatMentionsOnly: true }),
		'mentions',
	);
	// A muted chat stays off even if the mentions flag is left over from before.
	assert.equal(chatLevelFromColumns({ notifyChat: false, notifyChatMentionsOnly: true }), 'off');
	for (const level of CHAT_NOTIFY_LEVELS) {
		assert.equal(chatLevelFromColumns(chatLevelToColumns(level)), level);
	}
});

test('mentions-only chat delivers mentions but not ordinary messages', () => {
	const levels = Object.fromEntries(
		CHAT_NOTIFY_LEVELS.map((level) => [level, chatLevelToColumns(level)]),
	) as Record<(typeof CHAT_NOTIFY_LEVELS)[number], ReturnType<typeof chatLevelToColumns>>;
	assert.deepEqual(
		(['all', 'mentions', 'off'] as const).map((level) => [
			chatLevelAllows(levels[level], 'chat.message'),
			chatLevelAllows(levels[level], 'chat.mention'),
		]),
		[
			[true, true],
			[false, true],
			[false, false],
		],
	);
});
