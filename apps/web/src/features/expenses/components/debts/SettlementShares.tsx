import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@/components/animate-ui/primitives/base/collapsible';
import { Button } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { formatEuroCents } from '@/core/utils/money';
import { formatShortDate } from '@/core/utils/time';
import type { Expense } from '@/features/expenses/expense-types';
import { expensePicture } from '../ledger/expense-picture';
import type { SettlementPreview } from './use-debt-settlement';

/** The expenses a payment covers, folded away until someone wants to check them. */
export function SettlementShares({
	splits,
	ofPart,
	currency,
	expenses,
	shareCode,
	onLeave,
}: {
	splits: SettlementPreview['splits'];
	/** The whole amount can be paid as well, and that one is more than these expenses. */
	ofPart: boolean;
	currency: string | undefined;
	expenses: readonly Expense[];
	shareCode: string;
	/** A row leads to its expense on the page behind the sheet. */
	onLeave: () => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-debts.review');
	const [open, setOpen] = useState(false);
	return (
		<Collapsible open={open} onOpenChange={setOpen}>
			<div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
				<span className="min-w-[min(100%,7rem)] flex-1 text-body text-balance">
					{t(ofPart ? 'sharesOfPart' : 'shares', { count: splits.length })}
				</span>
				<CollapsibleTrigger
					render={<Button variant="secondary" />}
					aria-label={t('sharesToggle', { count: splits.length, open: open ? 'yes' : 'no' })}
				>
					{t(open ? 'hide' : 'show')}
				</CollapsibleTrigger>
			</div>
			<CollapsiblePanel transition={{ duration: 0.25, ease: 'easeOut' }}>
				<ul aria-label={t('sharesLabel')} className="flex flex-col py-1">
					{splits.map((split) => {
						const expense = expenses.find((item) => item.id === split.expenseId);
						return (
							<li
								key={split.id}
								className="relative flex min-h-14 min-w-0 flex-wrap items-center gap-x-3 rounded-lg py-1.5 has-[a:focus-visible]:ring-3 has-[a:focus-visible]:ring-ring has-[a:focus-visible]:ring-inset"
							>
								<span className="flex size-10 shrink-0 items-center justify-center">
									<ThingPhoto
										thing={
											expense ? expensePicture(expense.description, expense.category) : 'receipt'
										}
										box={40}
									/>
								</span>
								<span className="flex min-w-[min(100%,7rem)] flex-1 flex-col">
									<span className="text-sm font-semibold [overflow-wrap:break-word]">
										{expense ? (
											<Link
												href={`/wg/${encodeURIComponent(shareCode)}/expenses?highlight=${encodeURIComponent(split.expenseId)}`}
												onClick={onLeave}
												className="outline-none after:absolute after:inset-0 after:content-['']"
											>
												{expense.description}
											</Link>
										) : (
											t('expense')
										)}
									</span>
									<span className="text-meta text-muted-foreground">
										{split.offset
											? t('offset')
											: expense
												? formatShortDate(expense.occurredAt, undefined, locale)
												: t('currentShare')}
									</span>
								</span>
								<span className="ml-auto text-sm font-semibold whitespace-nowrap">
									{split.offset ? '\u2212' : ''}
									{formatEuroCents(split.amountCents, currency, { locale })}
								</span>
							</li>
						);
					})}
				</ul>
			</CollapsiblePanel>
		</Collapsible>
	);
}
