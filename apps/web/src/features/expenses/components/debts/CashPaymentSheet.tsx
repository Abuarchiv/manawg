'use client';

import { CalendarDays } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useDayText } from '@/core/hooks/use-day-text';
import { createIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { formatEuroCents } from '@/core/utils/money';
import { formatTimeFull } from '@/core/utils/time';
import { useMessage } from '@/shared/i18n/message';
import type { LedgerPayment } from '../ledger/ledger-days';
import { RollingAmount } from '../ledger/RollingAmount';
import { cashVoidError } from './settlement-errors';

/** A recorded cash payment; the two people of it can reverse it. */
export function CashPaymentSheet({
	payment,
	open,
	currentMemberId,
	shareCode,
	memberName,
	onClose,
	onVoided,
}: {
	/** Stays set while the sheet slides out. */
	payment: LedgerPayment;
	open: boolean;
	currentMemberId: string;
	shareCode: string;
	memberName: (id: string) => string;
	onClose: () => void;
	onVoided: (message: string) => void;
}) {
	const toast = useToast();
	const locale = useLocale();
	const t = useTranslations('expenses-debts.cash');
	const message = useMessage();
	const dayText = useDayText();
	const popupRef = useRef<HTMLDivElement>(null);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const [voiding, setVoiding] = useState(false);
	const voidingRef = useRef(false);
	// A retry after a network error or a server failure reuses the key, so it cannot void twice.
	const keyRef = useRef<string | null>(null);
	const from = memberName(payment.fromMemberId);
	const to = memberName(payment.toMemberId);
	const fromSelf = payment.fromMemberId === currentMemberId;
	const toSelf = payment.toMemberId === currentMemberId;
	const amount = formatEuroCents(payment.amountCents, payment.currency, { locale });

	async function voidPayment(): Promise<void> {
		if (voidingRef.current) return;
		keyRef.current ??= createIdempotencyKey();
		if (!keyRef.current) {
			toast.error(t('voidKeyUnavailable'));
			return;
		}
		voidingRef.current = true;
		setVoiding(true);
		try {
			const res = await apiFetch<{ amountCents: number }>(
				`/api/wg/${encodeURIComponent(shareCode)}/payments/manual/${encodeURIComponent(payment.id)}`,
				{
					method: 'DELETE',
					memberId: currentMemberId,
					headers: { 'Idempotency-Key': keyRef.current },
				},
			);
			if (!res.ok) {
				if (shouldReleaseIdempotencyKey(res.status, res.error)) keyRef.current = null;
				toast.error(message(cashVoidError(res.error)));
				return;
			}
			keyRef.current = null;
			onClose();
			onVoided(t('voided', { amount, from, to }));
		} finally {
			voidingRef.current = false;
			setVoiding(false);
		}
	}

	return (
		<>
			<Drawer open={open} onOpenChange={(next) => !next && onClose()}>
				<DrawerContent ref={popupRef} initialFocus={popupRef}>
					<SheetBar title={t('title')} />
					<div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-5 pb-5">
						<div className="flex flex-col items-center gap-1 text-center">
							<span aria-hidden className="mb-3 flex -space-x-4">
								<MemberAvatar name={from} size={92} />
								<MemberAvatar name={to} size={92} className="ring-4 ring-popover" />
							</span>
							<p className="text-lg font-semibold [overflow-wrap:anywhere]">
								{t('line', {
									fromSelf: fromSelf ? 'yes' : 'no',
									from,
									toSelf: toSelf ? 'yes' : 'no',
									to,
								})}
							</p>
							<RollingAmount
								cents={payment.amountCents}
								currency={payment.currency}
								className="justify-center"
							/>
						</div>
						{payment.completedAt && (
							<DetailRow icon={CalendarDays} label={t('paidAt')}>
								<time
									dateTime={payment.completedAt}
									title={formatTimeFull(payment.completedAt, locale)}
								>
									{dayText(new Date(payment.completedAt), 'short')}
								</time>
							</DetailRow>
						)}
					</div>
					{(fromSelf || toSelf) && (
						<div className="shrink-0 px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
							<Button
								size="lg"
								variant="destructive"
								className="w-full"
								disabled={voiding}
								aria-label={t('voidAria', { amount, from, to })}
								onClick={() => setConfirmOpen(true)}
							>
								{voiding && <Spinner data-icon="inline-start" aria-hidden />}
								{t('void')}
							</Button>
						</div>
					)}
				</DrawerContent>
			</Drawer>
			{/* Beside the sheet, not in it: only then it dims the sheet as well. */}
			<ConfirmDialog
				open={confirmOpen}
				onClose={() => setConfirmOpen(false)}
				onConfirm={() => void voidPayment()}
				variant="danger"
				title={t('voidTitle')}
				description={t('voidBody', { amount, from, to })}
				confirmLabel={t('void')}
			/>
		</>
	);
}
