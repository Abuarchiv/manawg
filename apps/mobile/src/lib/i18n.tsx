import { getLocales } from 'expo-localization';
import type { ReactNode } from 'react';
import { IntlProvider, useTranslations } from 'use-intl';
import { type Locale, resolveLocale } from '@/shared/i18n/locale';
import { type Message, type MessageKey, resolveMessage } from '@/shared/i18n/message';
import catalogs from '@/shared/i18n/messages';
import nativeMessages from '~/lib/native-messages';

/** The device language, resolved by the same rules as the web app. Android and iOS restart on a change. */
export const locale: Locale = resolveLocale({
	acceptLanguage: getLocales()
		.map((entry) => entry.languageTag)
		.join(','),
});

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

/** Like `useT`, with elements such as links in the place of the message's arguments. */
export function useRichT(): (key: MessageKey, values: Record<string, ReactNode>) => ReactNode {
	const translate = useTranslations() as unknown as {
		rich: (key: string, values: Record<string, ReactNode>) => ReactNode;
	};
	return (key, values) => translate.rich(key, values);
}

/** Translates a catalog key, or a `Message` returned by logic shared with the web app. */
export function useT(): (message: MessageKey | NativeKey | Message, values?: Values) => string {
	const translate = useTranslations() as unknown as (key: string, values?: Values) => string;
	return (message, values) =>
		typeof message === 'string' ? translate(message, values) : resolveMessage(translate, message);
}
