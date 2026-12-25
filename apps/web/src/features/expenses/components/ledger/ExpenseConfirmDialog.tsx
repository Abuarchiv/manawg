'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { formatEuroCents } from '@/core/utils/money';
import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';

export type ExpenseQuestion =
	| { kind: 'delete'; expense: Expense }
	| { kind: 'settle'; expense: Expense; split: ExpenseSplit };

/** Asks before an expense is deleted or a share changes between open and paid. */
export function ExpenseConfirmDialog({
	question,
	memberName,
	currentMemberId,
	finalFocus,
	onClose,
	onDelete,
	onToggleSettle,
}: {
	question: ExpenseQuestion | null;
	memberName: (id: string) => string;
	currentMemberId: string;
	/** Where focus goes once the dialog is gone; `true` is the element that opened it. */
	finalFocus: () => HTMLElement | true;
	onClose: () => void;
	onDelete: (expense: Expense) => void;
	onToggleSettle: (expenseId: string, split: ExpenseSplit) => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses.row');
	// Keeps the text in place while the dialog fades out.
	const last = useRef(question);
	if (question) last.current = question;
	const shown = last.current;
	if (!shown) return null;
	const { expense } = shown;
	const amount = (cents: number) => formatEuroCents(cents, expense.currency, { locale });
	const isPayer = expense.paidByMemberId === currentMemberId;
	const settled = shown.kind === 'settle' && shown.split.settledAt !== null;
	return (
		<AlertDialog open={question !== null} onOpenChange={(open) => !open && onClose()}>
			<AlertDialogContent finalFocus={finalFocus}>
				<AlertDialogHeader>
					<AlertDialogTitle>
						{shown.kind === 'delete'
							? t('deleteTitle')
							: t(settled ? 'markOpenTitle' : 'markPaidTitle')}
					</AlertDialogTitle>
					<AlertDialogDescription>
						{shown.kind === 'delete'
							? t('deleteBody', {
									description: expense.description,
									amount: amount(expense.amountCents),
								})
							: t(settled ? 'markOpenBody' : 'markPaidBody', {
									debtor: shown.split.debtorMemberId === currentMemberId ? 'you' : 'other',
									debtorName: memberName(shown.split.debtorMemberId),
									amount: amount(shown.split.amountCents),
									description: expense.description,
									payer: isPayer ? 'you' : 'other',
									payerName: memberName(expense.paidByMemberId),
								})}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel className="min-h-11">{t('cancel')}</AlertDialogCancel>
					<AlertDialogAction
						variant={shown.kind === 'delete' ? 'destructive' : 'default'}
						className="min-h-11"
						onClick={() => {
							if (shown.kind === 'delete') onDelete(expense);
							else onToggleSettle(expense.id, shown.split);
							onClose();
						}}
					>
						{shown.kind === 'delete' ? t('delete') : t(settled ? 'markOpen' : 'markPaid')}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
