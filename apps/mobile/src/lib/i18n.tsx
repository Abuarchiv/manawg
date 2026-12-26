import { getLocales } from 'expo-localization';
import type { ReactNode } from 'react';
import { IntlProvider, useTranslations } from 'use-intl';
import { type Locale, resolveLocale } from '@/shared/i18n/locale';
import { type Message, type MessageKey, resolveMessage } from '@/shared/i18n/message';
import de from '@/shared/i18n/messages/de';
import en from '@/shared/i18n/messages/en';
import es from '@/shared/i18n/messages/es';
import nativeMessages from '~/lib/native-messages';

/** The device language, resolved by the same rules as the web app. Android and iOS restart on a change. */
export const locale: Locale = resolveLocale({
	acceptLanguage: getLocales()
		.map((entry) => entry.languageTag)
		.join(','),
});

const catalogs = { de, en, es };
const messages = { ...catalogs[locale], native: nativeMessages[locale] };

export type NativeKey = `native.${keyof (typeof nativeMessages)['de']}`;
type Values = Record<string, string | number>;

export function I18nProvider({ children }: { children: ReactNode }) {
	return (
		<IntlProvider locale={locale} messages={messages} timeZone="Europe/Berlin">
			{children}
		</IntlProvider>
	);
}

/** Translates a catalog key, or a `Message` returned by logic shared with the web app. */
export function useT(): (message: MessageKey | NativeKey | Message, values?: Values) => string {
	const translate = useTranslations() as unknown as (key: string, values?: Values) => string;
	return (message, values) =>
		typeof message === 'string' ? translate(message, values) : resolveMessage(translate, message);
}
