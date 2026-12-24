import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import { parseValidDate } from '@/core/utils/time';
import { useMessage } from '@/shared/i18n/message';
import { LEDGER_ROW } from './ExpenseRow';
import { dayLabel, type LedgerPayment } from './ledger-days';

/** A recorded cash payment between two people. */
export function PaymentRow({
	payment,
	memberName,
	currentMemberId,
	onOpen,
}: {
	payment: LedgerPayment;
	memberName: (id: string) => string;
	currentMemberId: string;
	onOpen: (payment: LedgerPayment) => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-debts.cash');
	const message = useMessage();
	const from = memberName(payment.fromMemberId);
	const to = memberName(payment.toMemberId);
	const paidAt = payment.completedAt ? parseValidDate(payment.completedAt) : null;
	return (
		<li>
			<button
				type="button"
				tabIndex={0}
				aria-haspopup="dialog"
				onClick={() => onOpen(payment)}
				className={LEDGER_ROW}
			>
				<span aria-hidden className="relative size-12 shrink-0">
					<MemberAvatar name={from} size={32} className="absolute top-0 left-0" />
					<MemberAvatar
						name={to}
						size={32}
						className="absolute right-0 bottom-0 ring-[2.5px] ring-background"
					/>
				</span>
				<span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
					<span className="flex min-w-[min(100%,5rem)] flex-1 flex-col gap-0.5">
						<span className="text-body font-semibold [overflow-wrap:anywhere]">
							{t('line', {
								fromSelf: payment.fromMemberId === currentMemberId ? 'yes' : 'no',
								from,
								toSelf: payment.toMemberId === currentMemberId ? 'yes' : 'no',
								to,
							})}
						</span>
						{paidAt && (
							<span className="text-meta text-muted-foreground">
								{message(dayLabel(paidAt, new Date(), locale))}
							</span>
						)}
					</span>
					<span className="ml-auto text-body font-semibold whitespace-nowrap">
						{formatEuroCents(payment.amountCents, payment.currency, { locale })}
					</span>
				</span>
			</button>
		</li>
	);
}
