import { formatMoney } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { Locale } from '@/shared/i18n/locale';
import type { BubbleMessage } from './chat-types';

const CURRENCY_CODE = /^[A-Z]{3}$/;

/**
 * The amount of an expense notice in the reader's locale. New messages carry `amountCents` and
 * `currency`; older ones only the text formatted when they were written.
 */
export function systemAmountText(data: Record<string, unknown>, locale: Locale): string | null {
	const { amountCents, currency, amount } = data;
	if (typeof amountCents === 'number' && Number.isFinite(amountCents)) {
		const code =
			typeof currency === 'string' && CURRENCY_CODE.test(currency) ? currency : DEFAULT_CURRENCY;
		return formatMoney(amountCents, code, { locale });
	}
	return typeof amount === 'string' && amount.trim().length > 0 ? amount.trim() : null;
}

/** People who joined one after the other are one line; the first new message keeps a line of its own. */
export function foldJoins(
	messages: BubbleMessage[],
	firstUnreadId: string | null,
): BubbleMessage[] {
	const folded: BubbleMessage[] = [];
	for (const message of messages) {
		const previous = folded.at(-1);
		const names = joinedNames(message.systemPayload);
		if (
			message.systemKind === 'member.joined' &&
			previous?.systemKind === 'member.joined' &&
			message.id !== firstUnreadId
		)
			folded[folded.length - 1] = {
				...previous,
				systemPayload: { names: [...joinedNames(previous.systemPayload), ...names] },
			};
		else folded.push(message);
	}
	return folded;
}

/** Everyone a joined line names. */
export function joinedNames(payload: Record<string, unknown> | null | undefined): string[] {
	const { name, names } = payload ?? {};
	return (Array.isArray(names) ? names : [name]).filter(
		(entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
	);
}
