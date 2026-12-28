'use client';

import { useLocale } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import { NativeSelectOption } from '@/components/ui/native-select';
import { suggestCurrency } from '@/core/utils/suggest-currency';
import { DEFAULT_CURRENCY, SUPPORTED_CURRENCIES } from '@/core/validators/currencies';
import { intlTag, type Locale } from '@/shared/i18n/locale';
import { SelectRow } from './SelectRow';

/** What this device most likely pays with; the default until mounted, so hydration matches. */
export function useSuggestedCurrency(): string {
	const [suggested, setSuggested] = useState<string>(DEFAULT_CURRENCY);
	useEffect(() => {
		setSuggested(
			suggestCurrency(navigator.languages, Intl.DateTimeFormat().resolvedOptions().timeZone),
		);
	}, []);
	return suggested;
}

/** The flat's currency as a form row: the code, and in the list the names with the likely ones ahead of the full list. */
export function CurrencyRow({
	id,
	label,
	value,
	onChange,
	disabled = false,
}: {
	id: string;
	label: string;
	value: string;
	onChange: (currency: string) => void;
	disabled?: boolean;
}) {
	const locale = useLocale() as Locale;
	const suggested = useSuggestedCurrency();
	const { nameOf, sorted } = useMemo(() => {
		const tag = intlTag(locale);
		const names = new Intl.DisplayNames([tag], { type: 'currency' });
		const nameOf = (code: string) => `${code} · ${names.of(code) ?? code}`;
		const collator = new Intl.Collator(tag);
		const sorted = SUPPORTED_CURRENCIES.map((code) => ({ code, name: names.of(code) ?? code }))
			.sort((a, b) => collator.compare(a.name, b.name))
			.map(({ code }) => code);
		return { nameOf, sorted };
	}, [locale]);
	// Not the chosen one: the order would change under the arrow keys.
	const likely = [...new Set<string>([suggested, DEFAULT_CURRENCY])];
	const option = (code: string) => (
		<NativeSelectOption key={code} value={code}>
			{nameOf(code)}
		</NativeSelectOption>
	);
	return (
		<SelectRow
			id={id}
			label={label}
			display={value}
			value={value}
			onChange={onChange}
			disabled={disabled}
		>
			{likely.map(option)}
			<hr />
			{sorted.filter((code) => !likely.includes(code)).map(option)}
		</SelectRow>
	);
}
