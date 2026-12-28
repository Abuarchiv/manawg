import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { ParsedExpense } from '@/features/expenses/import-parsers';

/** The sum of the rows, one line for each currency; different currencies are never added up. */
export function ImportTotals({
	expenses,
	emptyCurrency,
	className,
}: {
	expenses: readonly ParsedExpense[];
	/** Shows a zero in this currency when there are no rows. */
	emptyCurrency?: string;
	className?: string;
}) {
	const totals = new Map<string, number>();
	for (const { currency, amountCents } of expenses) {
		totals.set(currency, (totals.get(currency) ?? 0) + amountCents);
	}
	if (totals.size === 0 && emptyCurrency) totals.set(emptyCurrency, 0);
	return [...totals].map(([currency, cents]) => (
		<RollingAmount
			key={currency}
			cents={cents}
			currency={currency}
			rem={2.5}
			className={className ?? ''}
		/>
	));
}
