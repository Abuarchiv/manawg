'use client';

import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { NativeSelectOption } from '@/components/ui/native-select';
import { FieldValue, ROW_FOCUS } from '@/components/wg/DetailRow';
import { SelectRow } from '@/components/wg/SelectRow';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import {
	clearLocaleCookie,
	deviceLocale,
	isLocale,
	LANGUAGES,
	LOCALE_COOKIE,
	LOCALES,
	type Locale,
	localeCookie,
} from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { saveAccountLocale, syncAccountLocale } from './account-locale';

type Choice = Locale | 'system';

/** No cookie means the device language decides, like the theme's `system`. */
function readChoice(): Choice {
	const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]*)`));
	return isLocale(match?.[1]) ? match[1] : 'system';
}
const choiceListeners = new Set<() => void>();
function subscribeChoice(listener: () => void) {
	choiceListeners.add(listener);
	return () => {
		choiceListeners.delete(listener);
	};
}

/**
 * Stores the choice in the cookie (rendering) and on the account. A reload renders every screen,
 * title and chunk in the new language; it is skipped when the language stays the same.
 */
async function applyChoice(next: Choice, current: string): Promise<void> {
	const locale = next === 'system' ? deviceLocale() : next;
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in Firefox; the helpers build the fixed value.
	document.cookie = next === 'system' ? clearLocaleCookie() : localeCookie(next);
	for (const listener of choiceListeners) listener();
	await saveAccountLocale(locale);
	if (locale === current) return;
	if ('serviceWorker' in navigator)
		navigator.serviceWorker.controller?.postMessage('refresh-shell');
	window.location.reload();
}

/**
 * Keeps the account language (push and mail) in step with the language shown, e.g. for accounts
 * from before English existed, after switching devices, or after a choice made signed out. The
 * path dependency retries after a sign-in that did not reload the page.
 */
export function DeviceLocaleSync() {
	const current = useLocale();
	const pathname = usePathname();
	// biome-ignore lint/correctness/useExhaustiveDependencies: the path only re-triggers the sync.
	useEffect(() => {
		if (isLocale(current)) void syncAccountLocale(current);
	}, [current, pathname]);
	return null;
}

/** `row` is a settings row and offers `System`; `footer` is the quiet list on the entry pages. */
export function LanguageSwitch({ variant }: { variant: 'row' | 'footer' }) {
	const t = useTranslations('settings.profile');
	const current = useLocale() as Locale;
	// The server cannot see the choice here; the first client render fills it in.
	const choice = useSyncExternalStore(subscribeChoice, readChoice, () => null);
	const online = useOnlineStatus();
	const [pending, setPending] = useState(false);
	const disabled = !online || pending;
	const id = useId();

	const choose = (next: string) => {
		if (disabled || (next !== 'system' && !isLocale(next))) return;
		setPending(true);
		void applyChoice(next, current).finally(() => setPending(false));
	};

	const options = LOCALES.map((value) => (
		<NativeSelectOption key={value} value={value} lang={value}>
			{LANGUAGES[value].name}
		</NativeSelectOption>
	));

	if (variant === 'row') {
		return (
			<SelectRow
				id={id}
				label={t('language')}
				display={
					choice === 'system' ? (
						t('languageSystem')
					) : (
						<span lang={choice ?? undefined}>{choice && LANGUAGES[choice].name}</span>
					)
				}
				value={choice ?? ''}
				disabled={disabled}
				onChange={choose}
			>
				{options}
				<NativeSelectOption value="system">{t('languageSystem')}</NativeSelectOption>
			</SelectRow>
		);
	}
	return (
		<span
			className={cn(
				ROW_FOCUS,
				'mx-0 inline-flex min-h-11 items-center px-2.5 has-disabled:opacity-60',
			)}
		>
			<FieldValue>
				<span lang={current}>{LANGUAGES[current].name}</span>
			</FieldValue>
			<select
				data-slot="native-select"
				aria-label={t('language')}
				value={current}
				onChange={(event) => choose(event.target.value)}
				disabled={disabled}
				className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
			>
				{options}
			</select>
		</span>
	);
}
