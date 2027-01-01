import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import type { LedgerPayment } from '../ledger/ledger-days';
import { PaymentRow } from '../ledger/PaymentRow';
import { CashPaymentSheet } from './CashPaymentSheet';

/** The recorded cash payments of the flat, newest first; a tap opens one, to look at or to reverse. */
export function PaymentsSheet({
	payments,
	open,
	onOpenChange,
	currentMemberId,
	shareCode,
	memberName,
	onVoided,
}: {
	payments: readonly LedgerPayment[];
	open: boolean;
	onOpenChange: (open: boolean) => void;
	currentMemberId: string;
	shareCode: string;
	memberName: (id: string) => string;
	onVoided: (message: string) => void;
}) {
	const t = useTranslations('expenses-debts.cash');
	// The payment stays set while its sheet slides out.
	const [detail, setDetail] = useState<{ payment: LedgerPayment; open: boolean } | null>(null);
	// A reversed payment leaves the list at once, not only when the reload is through.
	const [voided, setVoided] = useState<readonly string[]>([]);
	const listed = payments.filter(({ id }) => !voided.includes(id));
	return (
		<Drawer open={open} onOpenChange={onOpenChange}>
			<DrawerContent>
				<SheetBar title={t('listTitle')} />
				<ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(1.25rem,env(safe-area-inset-bottom))]">
					{listed.map((payment) => (
						<PaymentRow
							key={payment.id}
							payment={payment}
							memberName={memberName}
							currentMemberId={currentMemberId}
							onOpen={() => setDetail({ payment, open: true })}
						/>
					))}
				</ul>
				{detail && (
					<CashPaymentSheet
						// The retry key of a failed reversal belongs to this payment only.
						key={detail.payment.id}
						payment={detail.payment}
						open={detail.open}
						currentMemberId={currentMemberId}
						shareCode={shareCode}
						memberName={memberName}
						onClose={() => setDetail({ ...detail, open: false })}
						onVoided={(message) => {
							// Without the last payment there is no list to go back to.
							if (listed.length === 1) onOpenChange(false);
							setVoided([...voided, detail.payment.id]);
							onVoided(message);
						}}
					/>
				)}
			</DrawerContent>
		</Drawer>
	);
}
