'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type Ref, useEffect, useRef, useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import { importActionErrorMessage, type RecoveryAction } from '@/features/expenses/import-errors';
import type { ParsedExpense } from '@/features/expenses/import-parsers';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { ImportStepHeading } from './ImportStepHeading';
import { ImportUndo, type RemovedCount } from './ImportUndo';
import { formatImportDate } from './import-date';
import type { CommitResponse } from './import-wizard-types';

interface ImportResultStepProps {
	headingRef: Ref<HTMLHeadingElement>;
	result: CommitResponse;
	recoveryAction: RecoveryAction | null;
	onRecover: (action: RecoveryAction) => void;
	expensesHref: string;
	/** Rows of the preview, so an error can name the expense behind its index. */
	parsed?: readonly ParsedExpense[] | undefined;
	/** Rows of the preview the member took out. */
	deselected: ReadonlySet<number>;
	onRestart: () => void;
}

/** How the first imported things stick out of the moving box. */
const UNPACKED = [
	'left-[-3.25rem] top-6 -rotate-12',
	'left-10 -top-1',
	'left-[8.25rem] top-7 rotate-12',
];

export function ImportResultStep({
	headingRef,
	result,
	recoveryAction,
	onRecover,
	expensesHref,
	parsed = [],
	deselected,
	onRestart,
}: ImportResultStepProps) {
	const t = useTranslations('expenses-import');
	const renderMessage = useMessage();
	const locale = useLocale();
	const [undone, setUndone] = useState<RemovedCount | null>(null);
	const undoneHeading = useRef<HTMLHeadingElement>(null);
	useEffect(() => {
		if (undone !== null) undoneHeading.current?.focus({ preventScroll: true });
	}, [undone]);
	const failedRows = new Set(result.errors.map((item) => item.index));
	const imported = parsed.filter((_, index) => !deselected.has(index) && !failedRows.has(index));
	// Duplicates the server left out are only known as a number. Then neither the sum nor the things
	// can be named.
	const known = result.inserted > 0 && imported.length === result.inserted ? imported : [];
	if (undone !== null) {
		return (
			<section className="flex flex-col items-center gap-1 pt-4 text-center">
				<ThingPhoto
					thing="box"
					box={188}
					className="thing-shadow mb-3 duration-300 animate-in fade-in-0 zoom-in-90"
				/>
				<ImportStepHeading
					headingRef={undoneHeading}
					hint={undone !== 'unknown' && t('undo.removed', { count: undone })}
				>
					{t('undo.doneTitle')}
				</ImportStepHeading>
				<Link
					href={expensesHref}
					className={buttonVariants({ variant: 'ghost', className: 'mt-2' })}
				>
					{t('actions.toExpenses')}
				</Link>
				<ThumbAction bar>
					<Button size="lg" className="w-full" onClick={onRestart}>
						{t('actions.again')}
					</Button>
				</ThumbAction>
			</section>
		);
	}
	return (
		<section className="flex flex-col gap-8">
			<div className="flex flex-col items-center gap-1 pt-4 text-center">
				<span aria-hidden className={cn('relative isolate mb-3', known.length > 0 && 'mt-20')}>
					{known.slice(0, UNPACKED.length).map((expense, index) => (
						<span
							// biome-ignore lint/suspicious/noArrayIndexKey: parsed rows have no id and the list is static
							key={index}
							className={cn(
								'absolute -z-10 -translate-y-1/2 duration-700 ease-[cubic-bezier(0.25,1.35,0.5,1)] fill-mode-backwards animate-in fade-in-0 zoom-in-50 slide-in-from-bottom-24',
								UNPACKED[index],
							)}
							style={{ animationDelay: `${150 + index * 110}ms` }}
						>
							<ThingPhoto
								thing={expensePicture(expense.description, 'other', locale)}
								box={112}
								className="thing-shadow"
							/>
						</span>
					))}
					<ThingPhoto thing="box" box={188} className="thing-shadow" />
				</span>
				<ImportStepHeading
					headingRef={headingRef}
					hint={result.skipped > 0 && t('result.skipped', { count: result.skipped })}
				>
					{t('result.heading', { count: result.inserted })}
				</ImportStepHeading>
				{known.length > 0 && (
					<RollingAmount
						cents={known.reduce((sum, expense) => sum + expense.amountCents, 0)}
						currency="EUR"
						rem={2.5}
						className="justify-center"
					/>
				)}
				{result.warning && (
					<p className="pt-2 text-sm text-pretty text-muted-foreground">
						{result.warning === 'notification_delivery_failed'
							? t('result.warningFailed')
							: t('result.warningUnknown')}
					</p>
				)}
				{result.inserted > 0 && <ImportUndo importId={result.importId} onUndone={setUndone} />}
			</div>
			{result.errors.length > 0 && (
				<section aria-labelledby="import-rejected" className="flex flex-col gap-2">
					<SectionHead id="import-rejected">{t('result.rejectedTitle')}</SectionHead>
					<ul className="flex flex-col">
						{result.errors.map((item) => {
							const row = parsed[item.index];
							return (
								<li key={item.index} className="flex min-w-0 flex-col py-2.5">
									<span className="flex flex-wrap items-baseline gap-x-3 text-body font-semibold">
										<span className="min-w-[min(100%,8rem)] flex-1 hyphens-auto [overflow-wrap:break-word]">
											{row
												? row.description
												: t('result.rejectedEntry', { number: String(item.index + 1) })}
										</span>
										{row && (
											<span className="ml-auto whitespace-nowrap">
												{formatEuroCents(row.amountCents, row.currency, { locale })}
											</span>
										)}
									</span>
									{row && (
										<span className="text-meta text-muted-foreground">
											{formatImportDate(row.date, locale)}
										</span>
									)}
									<span className="text-sm text-pretty text-destructive">
										{renderMessage(importActionErrorMessage(item.reason))}
									</span>
								</li>
							);
						})}
					</ul>
					{recoveryAction && (
						<Button variant="secondary" onClick={() => onRecover(recoveryAction)}>
							{renderMessage(recoveryAction.label)}
						</Button>
					)}
				</section>
			)}
			<ThumbAction bar>
				<Link href={expensesHref} className={buttonVariants({ size: 'lg', className: 'w-full' })}>
					{t('actions.toExpenses')}
				</Link>
			</ThumbAction>
		</section>
	);
}
