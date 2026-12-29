'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CloseIcon } from '@/components/ui/icons';
import { ThingTile } from '@/components/ui/thing';
import { RowButton } from '@/components/wg/settings/rows';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { formatMoney } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { useLeftAsIs } from '@/features/expenses/components/recurring/use-left-as-is';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';
import { suggestRecurringExpense } from '@/features/expenses/recurring-suggestion';
import type { Locale } from '@/shared/i18n/locale';

/**
 * One row for an expense that comes back every month without a fixed cost. From the cached history
 * or not at all: it never shows loading or an error of its own.
 */
export function RecurringSuggestion({
	templates,
	onPick,
	onDismiss,
}: {
	templates: RecurringExpense[];
	/** Opens the new entry with these values. */
	onPick: (values: RecurringFormValues) => void;
	/** The row is about to leave with the focused button: move the focus elsewhere. */
	onDismiss: () => void;
}) {
	const t = useTranslations('expenses-recurring.found');
	const locale = useLocale() as Locale;
	const { wg, members, identity } = useWg();
	const { data } = useCachedFetch<ExpensesResponse>(
		`/api/wg/${encodeURIComponent(wg.shareCode)}/expenses`,
		{ memberId: identity.memberId },
	);
	const { left, leave } = useLeftAsIs(`manawg:recurring-suggestion:${wg.id}:${identity.memberId}`);
	const found =
		data && left
			? suggestRecurringExpense({
					expenses: data.expenses,
					templates,
					members,
					memberId: identity.memberId,
					currency: wg.currency,
					timeZone: wg.timeZone,
					dismissed: left,
				})
			: null;
	if (!found) return null;
	const { description: name, category, amountCents, currency } = found.values;

	return (
		<div className="flex items-center gap-3">
			<RowButton
				className="min-w-0 flex-1"
				lead={<ThingTile thing={expensePicture(name, category, locale)} size={40} />}
				label={t('row', { name })}
				detail={t('detail', {
					amount: formatMoney(amountCents, currency, { locale }),
					count: found.count,
				})}
				onClick={() => onPick(found.values)}
			/>
			<button
				type="button"
				aria-label={t('dismiss', { name })}
				className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary outline-none after:absolute after:-inset-1.5 focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-90"
				onClick={() => {
					onDismiss();
					leave([found.key]);
				}}
			>
				<CloseIcon aria-hidden className="size-4" />
			</button>
		</div>
	);
}
