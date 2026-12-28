import { parseAmount } from '@/core/utils/amount';
import { formatMoney } from '@/core/utils/money';
import { AMOUNT_MAX_CENTS, AMOUNT_MIN_CENTS } from '@/features/expenses/expense-constants';
import type { SplitMode } from '@/features/expenses/expense-form-draft';
import { isUnreadableShare } from '@/features/expenses/expense-split-input';
import type { ExpenseSplitShare } from '@/features/expenses/expense-types';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import { openSplitCents } from './manual-split-distribute';

export const SETTLED_ALERT_ID = 'expense-settled-shares';

const SHARE_FIELDS = { equal: 'participant', shares: 'weight', manual: 'share' } as const;

/** The control of one person in the split: a face, a weight or an amount. */
export const shareFieldId = (mode: SplitMode, memberId: string) =>
	`${SHARE_FIELDS[mode]}-${memberId}`;

export interface SaveBlocker {
	reason: Message;
	/** Where a tap on the save button leads; without one the check of the form marks the field. */
	target?: string;
	/** What the typed shares leave of the amount; negative when they are too much. */
	openCents?: number;
}

/** Why an expense cannot be saved although nothing in it is missing. */
export function saveBlocker(form: {
	amountText: string;
	splitMode: SplitMode;
	manualSplits: Readonly<Record<string, string>>;
	/** Who has a field in the split, in the order shown. */
	people: ReadonlyArray<{ id: string; name: string; active: boolean }>;
	/** What would be saved right now; null while the split does not add up. */
	splits: readonly ExpenseSplitShare[] | null;
	/** Paid shares the edit would change, by name. */
	settledNames: readonly string[];
	/** Who paid, as shown in the form. */
	payer: { id: string; name: string };
	identityMemberId: string;
	currency: string;
	locale: Locale;
}): SaveBlocker | null {
	const { amountText, splitMode, manualSplits, people, splits, payer, currency, locale } = form;
	const [settledName] = form.settledNames;
	if (settledName) {
		return {
			reason: { key: 'expenses-form.blocked.settledShare', values: { name: settledName } },
			target: SETTLED_ALERT_ID,
		};
	}
	const amount = parseAmount(amountText, currency, locale);
	if (amountText.trim() && (amount === null || amount > AMOUNT_MAX_CENTS)) {
		return { reason: { key: 'expenses-form.blocked.amount' } };
	}
	if (amount === null || amount < AMOUNT_MIN_CENTS) return null;
	const openCents =
		splitMode === 'manual' ? openSplitCents(manualSplits, amount, currency, locale) : 0;
	if (openCents !== 0) {
		const free = people.filter((member) => member.active);
		const next = free.find((member) => !manualSplits[member.id]?.trim()) ?? free[0];
		const unreadable = people.some((member) =>
			isUnreadableShare(manualSplits[member.id], currency, locale),
		);
		return {
			reason: {
				key: openCents > 0 ? 'expenses-form.blocked.open' : 'expenses-form.blocked.tooMuch',
				values: { amount: formatMoney(Math.abs(openCents), currency, { locale }) },
			},
			...(next && !unreadable ? { target: shareFieldId('manual', next.id) } : {}),
			openCents,
		};
	}
	if (splits && !checkPaidByGuard(payer.id, form.identityMemberId, splits).ok) {
		return {
			reason: { key: 'expenses-form.blocked.ownShare', values: { payer: payer.name } },
			target: shareFieldId(splitMode, form.identityMemberId),
		};
	}
	return null;
}
