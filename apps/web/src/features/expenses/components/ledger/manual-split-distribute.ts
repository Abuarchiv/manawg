import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import type { Locale } from '@/shared/i18n/locale';

const typedCents = (raw: string | undefined, currency: string, locale: Locale) =>
	parseAmount(raw ?? '', currency, locale) ?? 0;

/** What the typed shares leave of the amount; negative when they add up to more. */
export function openSplitCents(
	manualSplits: Readonly<Record<string, string>>,
	amountCents: number,
	currency: string,
	locale: Locale,
): number {
	return Object.values(manualSplits).reduce(
		(rest, raw) => rest - typedCents(raw, currency, locale),
		amountCents,
	);
}

/** Shares what is left out among those without an amount, or among everyone once all have one. */
export function distributeRemainderCents(
	manualSplits: Readonly<Record<string, string>>,
	members: ReadonlyArray<{ id: string }>,
	remainderCents: number,
	currency: string,
	locale: Locale,
): Record<string, string> {
	const next = { ...manualSplits };
	const empty = members.filter(({ id }) => typedCents(manualSplits[id], currency, locale) === 0);
	const targets = empty.length > 0 ? empty : members;
	const each = Math.floor(remainderCents / targets.length);
	let leftover = remainderCents % targets.length;
	for (const { id } of targets) {
		const cents = typedCents(manualSplits[id], currency, locale) + each + (leftover-- > 0 ? 1 : 0);
		next[id] = formatAmountInput(cents, currency, locale);
	}
	return next;
}
