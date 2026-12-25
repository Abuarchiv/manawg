'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { formatEuroCents } from '@/core/utils/money';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';
import { debtKey } from './money-headline';

const HEADING_ID = 'open-payments-heading';

/** The member's open debts, one person per row; swiping a row to the right settles it as well. */
export function OpenPayments({
	debts,
	currentMemberId,
	onSettle,
}: {
	debts: readonly SimplifiedDebt[];
	currentMemberId: string;
	onSettle: (debt: SimplifiedDebt) => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-debts');
	return (
		<section aria-labelledby={HEADING_ID} className="-mt-2">
			<h2 id={HEADING_ID} className="sr-only">
				{t('open.title')}
			</h2>
			<ul aria-labelledby={HEADING_ID} className="-mx-5 flex flex-col">
				{debts.map((debt) => {
					const iOwe = debt.fromId === currentMemberId;
					const person = iOwe ? debt.toName : debt.fromName;
					const amount = formatEuroCents(debt.cents, debt.currency, { locale });
					return (
						<li key={debtKey(debt)}>
							<SwipeRow
								right={{
									icon: CheckIcon,
									label: t('settle.button'),
									onCommit: () => onSettle(debt),
								}}
							>
								<div className="flex min-h-14.5 flex-wrap items-center gap-x-3 gap-y-1 px-5 py-1.5">
									<MemberAvatar name={person} size={48} />
									<span className="flex min-w-min flex-1 flex-col">
										<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
											{t(iOwe ? 'open.to' : 'open.from', { name: person })}
										</span>
										<span className="text-body font-semibold whitespace-nowrap">{amount}</span>
									</span>
									<Button
										variant="secondary"
										className="ml-auto"
										aria-label={t('settle.buttonAria', {
											debtor: debt.fromName,
											creditor: debt.toName,
											amount,
										})}
										onClick={() => onSettle(debt)}
									>
										{t('settle.button')}
									</Button>
								</div>
							</SwipeRow>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
