'use client';

import { useTranslations } from 'next-intl';
import { type SyntheticEvent, useEffect, useMemo, useRef, useState } from 'react';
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
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { RecurringForm } from '@/features/expenses/components/recurring/RecurringForm';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';

interface RecurringFormSheetProps {
	open: boolean;
	/** The entry to edit; without one the sheet creates a new entry. */
	recurringExpense?: RecurringExpense;
	/** What a new entry starts with: a name, or every field. */
	suggestion?: string | RecurringFormValues;
	members: MemberOption[];
	defaultPaidByMemberId: string;
	submitting: boolean;
	saveError?: string | null | undefined;
	onClose: () => void;
	onSubmit: (values: RecurringFormValues) => void;
}

/** Sheet for a new or saved fixed cost. Typed values are only dropped after a confirmation. */
export function RecurringFormSheet({
	open,
	recurringExpense,
	suggestion,
	members,
	defaultPaidByMemberId,
	submitting,
	saveError,
	onClose,
	onSubmit,
}: RecurringFormSheetProps) {
	const t = useTranslations('expenses-recurring.modal');
	const [confirmClose, setConfirmClose] = useState(false);
	const dirtyRef = useRef(false);
	// Every open starts clean: no leftover draft, no pending confirmation.
	useEffect(() => {
		if (!open) return;
		dirtyRef.current = false;
		setConfirmClose(false);
	}, [open]);
	// The form seeds its fields once, so it is keyed by template id: another template gets fresh
	// values, while a roster refresh or re-render never discards what the user typed.
	const initial = useMemo(
		() =>
			recurringExpense && {
				description: recurringExpense.description,
				category: recurringExpense.category,
				amountCents: recurringExpense.amountCents,
				currency: recurringExpense.currency,
				paidByMemberId: recurringExpense.paidByMemberId,
				intervalMonths: recurringExpense.intervalMonths,
				nextDueAt: recurringExpense.nextDueAt,
				splits: recurringExpense.splits,
			},
		[recurringExpense],
	);
	const trackChange = (event: SyntheticEvent<HTMLDivElement>) => {
		const { target } = event;
		if (
			target instanceof Element &&
			target.closest(
				event.type === 'click'
					? '[data-slot="toggle-group-item"], [role="checkbox"]'
					: 'input, select',
			)
		)
			dirtyRef.current = true;
	};
	const requestClose = () => {
		if (submitting) return;
		if (dirtyRef.current) setConfirmClose(true);
		else onClose();
	};
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next) requestClose();
			}}
		>
			<DrawerContent
				// The form brings its own ground and covers the sheet; the handle lies on top of it.
				className="bg-transparent *:data-[slot=drawer-swipe-handle]:absolute"
				// An empty entry starts with its amount; a filled one leaves the keyboard closed.
				initialFocus={() =>
					initial || typeof suggestion === 'object'
						? true
						: document.getElementById('recurring-amount')
				}
			>
				<div
					className="@container flex min-h-0 flex-1 flex-col [&>form]:min-h-0 [&>form]:flex-1"
					onInputCapture={trackChange}
					onChangeCapture={trackChange}
					onClickCapture={trackChange}
				>
					<RecurringForm
						key={
							recurringExpense?.id ??
							(typeof suggestion === 'object' ? suggestion.description : suggestion)
						}
						members={members}
						initial={initial}
						suggestion={suggestion}
						defaultPaidByMemberId={defaultPaidByMemberId}
						submitting={submitting}
						saveError={saveError}
						onSubmit={onSubmit}
					/>
				</div>
				<AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>{t('discardTitle')}</AlertDialogTitle>
							<AlertDialogDescription>{t('discardBody')}</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel className="min-h-11">{t('keepEditing')}</AlertDialogCancel>
							<AlertDialogAction variant="destructive" className="min-h-11" onClick={onClose}>
								{t('discard')}
							</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</DrawerContent>
		</Drawer>
	);
}
