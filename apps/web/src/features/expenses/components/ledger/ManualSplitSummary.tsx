'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { Dispatch, SetStateAction } from 'react';
import { Button } from '@/components/ui/button';
import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { formatEuroCents } from '@/core/utils/money';
import { cn } from '@/shared/lib/cn';
import type { MemberRef } from '@/shared/lib/member-types';
import { distributeRemainderCents } from './manual-split-distribute';

interface ManualSplitSummaryProps {
	amountStr: string;
	currency: string;
	manualSplits: Record<string, string>;
	members: ReadonlyArray<MemberRef>;
	setManualSplits: Dispatch<SetStateAction<Record<string, string>>>;
	disabled?: boolean;
}

export function ManualSplitSummary({
	amountStr,
	currency,
	manualSplits,
	members,
	setManualSplits,
	disabled = false,
}: ManualSplitSummaryProps) {
	const locale = useLocale();
	const t = useTranslations('expenses-form.split');
	const totalEuros = parseEuroAmount(amountStr, locale) ?? 0;
	const totalCents = eurosToCents(totalEuros);
	const splitCents = Object.values(manualSplits).reduce((sum, raw) => {
		const v = parseEuroAmount(raw, locale);
		return v === null ? sum : sum + eurosToCents(v);
	}, 0);
	const remainderCents = totalCents - splitCents;
	const balanced = totalCents > 0 && remainderCents === 0;
	const label = balanced ? t('balanced') : remainderCents < 0 ? t('tooMuch') : t('open');

	function distributeRemainder(): void {
		if (totalCents <= 0 || remainderCents === 0) return;
		// Compute the next state from the same snapshot remainderCents came
		// from, outside any updater, so StrictMode's double-invoked updaters
		// cannot apply the remainder against a different base.
		setManualSplits(distributeRemainderCents(manualSplits, members, remainderCents, locale));
	}

	return (
		<div className="flex flex-col gap-2 pt-2">
			<p
				aria-live="polite"
				className={cn(
					'flex flex-wrap justify-between gap-x-3 text-body font-semibold',
					remainderCents < 0 && 'text-destructive-text',
				)}
			>
				<span>
					{t('sum')} {formatEuroCents(splitCents, currency, { locale })}
				</span>
				<span>
					{label}
					{!balanced && `: ${formatEuroCents(Math.abs(remainderCents), currency, { locale })}`}
				</span>
			</p>
			{!balanced && totalCents > 0 && (
				<Button type="button" variant="secondary" onClick={distributeRemainder} disabled={disabled}>
					{t('distribute')}
				</Button>
			)}
		</div>
	);
}
