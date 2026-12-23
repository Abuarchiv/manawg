'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, type Ref, useId } from 'react';
import { Switch } from '@/components/animate-ui/components/base/switch';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import { UNKNOWN_NAME } from '@/features/expenses/import-parsers';
import { type ImportPerson, ImportPreviewRow } from './ImportPreviewRow';
import { ImportStepHeading } from './ImportStepHeading';
import { RejectedRows } from './RejectedRows';
import type { ImportWizardState } from './use-import-wizard';

export function ImportPreviewStep({
	headingRef,
	wizard,
	error,
}: {
	headingRef: Ref<HTMLHeadingElement>;
	wizard: ImportWizardState;
	error: ReactNode;
}) {
	const t = useTranslations('expenses-import');
	const tCommon = useTranslations('common');
	const duplicatesId = useId();
	const { busy, selectedCount, preview, mapping, memberOptions, skipIndexes } = wizard;
	if (!preview) return null;
	const rejected = preview.rejected ?? [];
	const selectedCents = preview.parsed.reduce(
		(sum, expense, index) => (skipIndexes.has(index) ? sum : sum + expense.amountCents),
		0,
	);
	function resolvePerson(parsedName: string): ImportPerson {
		const member = memberOptions.find((option) => option.id === mapping[parsedName]);
		const shown = parsedName === UNKNOWN_NAME ? tCommon('unknownPerson') : parsedName;
		return member ?? { id: parsedName, name: shown };
	}
	return (
		<section className="flex flex-col gap-5">
			<ImportStepHeading headingRef={headingRef} hint={t('preview.hint')}>
				{t('preview.heading')}
			</ImportStepHeading>
			{error}
			<div aria-live="polite" aria-atomic="true">
				<RollingAmount cents={selectedCents} currency="EUR" rem={3.25} />
				<p className="text-body text-muted-foreground">
					{t('preview.selected', {
						count: String(selectedCount),
						total: String(preview.parsed.length),
					})}
				</p>
			</div>
			{rejected.length > 0 && (
				<div className="flex flex-col">
					<p className="text-body font-semibold">
						{t('preview.rejectedTitle', { count: rejected.length })}
					</p>
					<RejectedRows rejected={rejected} />
				</div>
			)}
			<ul aria-label={t('preview.listAria')} className="flex flex-col">
				{preview.parsed.map((expense, index) => (
					<ImportPreviewRow
						// biome-ignore lint/suspicious/noArrayIndexKey: parsed rows have no id; the list is static and index is the skip key
						key={`${expense.date}-${index}`}
						index={index}
						expense={expense}
						resolvePerson={resolvePerson}
						skipped={skipIndexes.has(index)}
						disabled={busy}
						onToggle={wizard.toggleSkip}
					/>
				))}
			</ul>
			<div className="flex min-h-13 items-center gap-4 border-t border-border pt-4">
				<label htmlFor={duplicatesId} className="flex min-w-0 flex-1 flex-col">
					<span className="text-body font-semibold">{t('preview.skipDuplicates')}</span>
					<span className="text-meta text-pretty text-muted-foreground">
						{t('preview.skipDuplicatesHint')}
					</span>
				</label>
				<Switch
					className="shrink-0"
					id={duplicatesId}
					checked={wizard.skipDuplicates}
					onCheckedChange={(checked) => wizard.setSkipDuplicates(checked === true)}
					disabled={busy}
				/>
			</div>
			<output className="sr-only">{busy && t('actions.importing')}</output>
			<ThumbAction bar>
				<Button
					size="lg"
					className="w-full"
					disabled={busy || selectedCount === 0}
					focusableWhenDisabled={busy}
					aria-busy={busy}
					onClick={() => void wizard.submitCommit()}
				>
					{busy && <Spinner data-icon="inline-start" aria-hidden />}
					{busy ? t('actions.importing') : t('actions.import', { count: selectedCount })}
				</Button>
			</ThumbAction>
		</section>
	);
}
