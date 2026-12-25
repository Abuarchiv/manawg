import type { MessageKey } from '@/shared/i18n/message';

export type SettingsTab = 'profile' | 'notifications' | 'access' | 'data';

export const SETTINGS_TABS: ReadonlyArray<{ id: SettingsTab; label: MessageKey; hash: string }> = [
	{ id: 'profile', label: 'shell.nav.settings', hash: '#profile' },
	{ id: 'notifications', label: 'shell.nav.notifications', hash: '#notifications' },
	{ id: 'access', label: 'shell.nav.access', hash: '#access' },
	{ id: 'data', label: 'shell.nav.data', hash: '#data' },
];

export function getSettingsTabFromHash(hash: string): SettingsTab {
	return SETTINGS_TABS.find((tab) => tab.hash === hash)?.id ?? 'profile';
}
