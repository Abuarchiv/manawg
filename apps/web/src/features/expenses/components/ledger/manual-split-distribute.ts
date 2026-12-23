import { eurosToCents, formatCentsInput, parseEuroAmount } from '@/core/utils/amount';
import type { Locale } from '@/shared/i18n/locale';

const typedCents = (raw: string | undefined, locale: Locale) =>
	eurosToCents(parseEuroAmount(raw ?? '', locale) ?? 0);

/** What the typed shares leave of the amount; negative when they add up to more. */
export function openSplitCents(
	manualSplits: Readonly<Record<string, string>>,
	amountCents: number,
	locale: Locale = 'de',
): number {
	return Object.values(manualSplits).reduce(
		(rest, raw) => rest - typedCents(raw, locale),
		amountCents,
	);
}

/** Shares what is left out among those without an amount, or among everyone once all have one. */
export function distributeRemainderCents(
	manualSplits: Readonly<Record<string, string>>,
	members: ReadonlyArray<{ id: string }>,
	remainderCents: number,
	locale: Locale = 'de',
): Record<string, string> {
	const next = { ...manualSplits };
	const empty = members.filter(({ id }) => typedCents(manualSplits[id], locale) === 0);
	const targets = empty.length > 0 ? empty : members;
	const each = Math.floor(remainderCents / targets.length);
	let leftover = remainderCents % targets.length;
	for (const { id } of targets) {
		const cents = typedCents(manualSplits[id], locale) + each + (leftover-- > 0 ? 1 : 0);
		next[id] = formatCentsInput(cents, locale);
	}
	return next;
}
