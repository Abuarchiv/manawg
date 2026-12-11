export function isQuietHoursActive(
	currentHour: number,
	quietStartHour: number | null,
	quietEndHour: number | null,
): boolean {
	if (quietStartHour === null || quietEndHour === null) return false;
	if (quietStartHour === quietEndHour) return false;
	if (quietStartHour < quietEndHour) {
		return currentHour >= quietStartHour && currentHour < quietEndHour;
	}
	return currentHour >= quietStartHour || currentHour < quietEndHour;
}

export const CHAT_NOTIFY_LEVELS = ['all', 'mentions', 'off'] as const;
export type ChatNotifyLevel = (typeof CHAT_NOTIFY_LEVELS)[number];

/** Chat is stored as `notify_chat` (the original on/off switch) plus a mentions-only flag. */
export interface ChatNotifyColumns {
	notifyChat: boolean;
	notifyChatMentionsOnly: boolean;
}

export function chatLevelFromColumns(columns: ChatNotifyColumns): ChatNotifyLevel {
	if (!columns.notifyChat) return 'off';
	return columns.notifyChatMentionsOnly ? 'mentions' : 'all';
}

export function chatLevelToColumns(level: ChatNotifyLevel): ChatNotifyColumns {
	return { notifyChat: level !== 'off', notifyChatMentionsOnly: level === 'mentions' };
}

/** Whether a chat push of `event` reaches a member at this level; mentions pass at `mentions`. */
export function chatLevelAllows(
	columns: ChatNotifyColumns,
	event: 'chat.message' | 'chat.mention' | (string & {}),
): boolean {
	const level = chatLevelFromColumns(columns);
	return level === 'all' || (level === 'mentions' && event === 'chat.mention');
}

/** Days before the due day that an assigned chore is first reminded (0 = on the due day). */
export const CHORE_REMINDER_LEAD_DAYS = [0, 1] as const;
export type ChoreReminderLeadDays = (typeof CHORE_REMINDER_LEAD_DAYS)[number];
