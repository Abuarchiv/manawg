'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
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
import { Button } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { RecurringTemplateItem } from './RecurringTemplateItem';

interface RecurringExpensesSectionProps {
	recurringExpenses: RecurringExpense[];
	recurringFilterActive: boolean;
	wgBaseHref: string;
	shareCode: string;
	hiddenRecurringCount: number;
	visibleRecurringExpenses: RecurringExpense[];
	recurringId: string | null;
	recurringActionPending: boolean;
	creatingRecurringId: string | null;
	isPending: (id: string) => boolean;
	onCreateFromTemplate: (item: RecurringExpense) => void;
	onEditTemplate: (item: RecurringExpense) => void;
	onDeleteTemplate: (item: RecurringExpense) => void;
	onPrepareNewExpense: () => void;
	memberName: (id: string) => string;
	currentMemberId: string;
	isAdmin: boolean;
}

export function RecurringExpensesSection({
	recurringExpenses,
	recurringFilterActive,
	wgBaseHref,
	shareCode,
	hiddenRecurringCount,
	visibleRecurringExpenses,
	recurringId,
	recurringActionPending,
	creatingRecurringId,
	isPending,
	onCreateFromTemplate,
	onEditTemplate,
	onDeleteTemplate,
	onPrepareNewExpense,
	memberName,
	currentMemberId,
	isAdmin,
}: RecurringExpensesSectionProps): React.ReactElement {
	const t = useTranslations('expenses.recurring');
	const [deleteCandidate, setDeleteCandidate] = useState<RecurringExpense | null>(null);
	// The dialog has no trigger; after deletion the row that focus would return to is gone.
	const sectionRef = useRef<HTMLElement>(null);
	const deletedRef = useRef(false);
	return (
		<>
			<section
				ref={sectionRef}
				id="recurring-expenses"
				tabIndex={-1}
				aria-labelledby="recurring-expenses-heading"
				className="flex scroll-mt-24 flex-col gap-2 outline-none"
			>
				<SectionHead
					id="recurring-expenses-heading"
					{...(hiddenRecurringCount > 0
						? {
								href: `${wgBaseHref}/expenses?filter=recurring`,
								action: t('showAll', { count: String(recurringExpenses.length) }),
							}
						: {})}
				>
					{recurringFilterActive ? t('focusHeading') : t('toggle')}
				</SectionHead>
				{recurringExpenses.length === 0 ? (
					<div className="flex flex-col items-center gap-1 py-4 text-center">
						<ThingPhoto thing="router" box={150} className="mb-3" />
						<p className="text-lg font-bold text-balance">{t('emptyTitle')}</p>
						<p className="text-body text-pretty text-muted-foreground">{t('emptyBody')}</p>
						<Button className="mt-3" onClick={onPrepareNewExpense}>
							{t('prepare')}
						</Button>
					</div>
				) : (
					<ul className="flex flex-col">
						{visibleRecurringExpenses.map((item) => (
							<RecurringTemplateItem
								key={item.id}
								item={item}
								shareCode={shareCode}
								highlighted={item.id === recurringId}
								pending={recurringActionPending || isPending(item.id)}
								creating={creatingRecurringId === item.id}
								memberName={memberName}
								currentMemberId={currentMemberId}
								isAdmin={isAdmin}
								onCreate={onCreateFromTemplate}
								onEdit={onEditTemplate}
								onRequestDelete={setDeleteCandidate}
							/>
						))}
					</ul>
				)}
			</section>
			<AlertDialog
				open={deleteCandidate !== null}
				onOpenChange={(next) => {
					if (!next) setDeleteCandidate(null);
				}}
			>
				<AlertDialogContent
					finalFocus={() => {
						if (!deletedRef.current) return true;
						deletedRef.current = false;
						return sectionRef.current;
					}}
				>
					<AlertDialogHeader>
						<AlertDialogTitle>{t('deleteTitle')}</AlertDialogTitle>
						<AlertDialogDescription>
							{t('deleteBody', { description: deleteCandidate?.description ?? '' })}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel className="min-h-11">{t('cancel')}</AlertDialogCancel>
						<AlertDialogAction
							variant="destructive"
							className="min-h-11"
							disabled={recurringActionPending}
							onClick={() => {
								if (deleteCandidate) {
									deletedRef.current = true;
									onDeleteTemplate(deleteCandidate);
								}
								setDeleteCandidate(null);
							}}
						>
							{t('delete')}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
