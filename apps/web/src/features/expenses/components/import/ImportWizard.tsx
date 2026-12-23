'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { useMessage } from '@/shared/i18n/message';
import { markOverlayNavigation } from '@/shared/lib/use-dismiss-on-back';
import { ImportHeader } from './ImportHeader';
import { ImportHistory } from './ImportHistory';
import { ImportInputStep } from './ImportInputStep';
import { ImportMappingStep } from './ImportMappingStep';
import { ImportPreviewStep } from './ImportPreviewStep';
import { ImportResultStep } from './ImportResultStep';
import { type ImportSourceKind, ImportSourcePicker } from './ImportSourcePicker';
import { ImportStepHeading } from './ImportStepHeading';
import type { ImportStep } from './import-wizard-types';
import { RejectedRows } from './RejectedRows';
import { useImportBackGuard } from './use-import-back-guard';
import { useImportWizard } from './use-import-wizard';

/** Moves focus to the new step's heading whenever the step changes (not on first render). */
function useStepHeadingFocus(step: ImportStep) {
	const stepHeadingRef = useRef<HTMLHeadingElement>(null);
	const previousStepRef = useRef<ImportStep | null>(null);
	useEffect(() => {
		const previousStep = previousStepRef.current;
		previousStepRef.current = step;
		if (previousStep === null || previousStep === step) return;
		const heading = stepHeadingRef.current;
		if (!heading) return;
		heading.focus({ preventScroll: true });
		window.scrollTo({ top: 0, behavior: 'instant' });
	}, [step]);
	return stepHeadingRef;
}

const PREVIOUS_STEP: Partial<Record<ImportStep, ImportStep>> = {
	input: 'source',
	mapping: 'input',
	preview: 'mapping',
};

export function ImportWizard() {
	const t = useTranslations('expenses-import');
	const renderMessage = useMessage();
	const wizard = useImportWizard();
	const { step, source, input, busy, error, recoveryAction, stepNumber } = wizard;
	const { rawPayload, ocrRunning } = input;
	const stepHeadingRef = useStepHeadingFocus(step);
	const router = useRouter();
	const [leaveOpen, setLeaveOpen] = useState(false);
	const [sourceToChange, setSourceToChange] = useState<ImportSourceKind | null>(null);
	const returnHref = `/wg/${wizard.encodedCode}/expenses`;
	const locked = busy || ocrRunning;
	const previous = PREVIOUS_STEP[step];
	const backGuardActive =
		step !== 'commit' &&
		wizard.commitState !== 'done' &&
		(step !== 'source' || Boolean(rawPayload));
	const leaveThroughGuard = useImportBackGuard(backGuardActive, () => {
		if (locked) return;
		if (previous) wizard.goTo(previous);
		else if (rawPayload) setLeaveOpen(true);
	});
	const leave = () => {
		markOverlayNavigation();
		if (!backGuardActive) {
			router.push(returnHref);
			return;
		}
		leaveThroughGuard(leaveOpen ? 2 : 1, () => router.replace(returnHref));
	};

	const refused = recoveryAction?.kind === 'input';
	/** The card right below the note then has the one button. */
	const cardAsksForFile = step === 'input' && refused && wizard.fileChosen;

	const errorNote = error && (
		<Alert id="import-error" tabIndex={-1} variant="destructive" className="outline-none">
			<AlertDescription className="flex flex-col items-start gap-2">
				<span>{renderMessage(error)}</span>
				{wizard.unreadableRows.length > 0 && <RejectedRows rejected={wizard.unreadableRows} />}
				{recoveryAction && !cardAsksForFile && (
					<Button
						variant="secondary"
						disabled={locked}
						onClick={() => wizard.applyRecoveryAction(recoveryAction)}
					>
						{renderMessage(recoveryAction.label)}
					</Button>
				)}
			</AlertDescription>
		</Alert>
	);

	return (
		<div className="flex w-full min-w-0 flex-col gap-6 px-5 pb-6">
			<ImportHeader
				stepNumber={stepNumber}
				onBack={previous ? () => wizard.goTo(previous) : null}
				leaveHref={returnHref}
				disabled={locked}
				onLeave={(event) => {
					if (locked) {
						event.preventDefault();
						return;
					}
					if (rawPayload && wizard.commitState !== 'done') {
						event.preventDefault();
						setLeaveOpen(true);
					} else if (backGuardActive) {
						event.preventDefault();
						leave();
					}
				}}
			/>
			{/* No movement here: a transform would carry the fixed main button along. */}
			<div key={step} className="duration-200 animate-in fade-in-0">
				{step === 'source' && (
					<section className="@container relative flex flex-col gap-5">
						{/* What was in the old app moves in; with very large text the words need the room. */}
						<span aria-hidden className="absolute top-12 -right-7 @max-[16rem]:hidden">
							<ThingPhoto
								thing="coins"
								box={92}
								className="absolute -top-[52px] left-2.5 duration-500 animate-in fade-in-0 slide-in-from-bottom-12"
							/>
							<ThingPhoto
								thing="box"
								box={152}
								className="relative duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 slide-in-from-right-16"
							/>
						</span>
						<div className="max-w-[72%] @max-[16rem]:max-w-none">
							<ImportStepHeading headingRef={stepHeadingRef} hint={t('source.hint')}>
								{t('source.heading')}
							</ImportStepHeading>
						</div>
						<ImportSourcePicker
							value={source}
							onChange={(value) => {
								if (wizard.losesInput(value)) setSourceToChange(value);
								else wizard.chooseSource(value);
							}}
						/>
						<ImportHistory />
					</section>
				)}
				{step === 'input' && source && (
					<ImportInputStep
						headingRef={stepHeadingRef}
						source={source}
						input={input}
						busy={busy}
						refused={refused}
						onPreview={() => void wizard.submitPreview()}
						error={errorNote}
					/>
				)}
				{step === 'mapping' && wizard.preview && (
					<ImportMappingStep headingRef={stepHeadingRef} wizard={wizard} error={errorNote} />
				)}
				{step === 'preview' && wizard.preview && (
					<ImportPreviewStep headingRef={stepHeadingRef} wizard={wizard} error={errorNote} />
				)}
				{step === 'commit' && wizard.commitResult && (
					<ImportResultStep
						headingRef={stepHeadingRef}
						result={wizard.commitResult}
						recoveryAction={wizard.commitRecoveryAction}
						onRecover={wizard.applyRecoveryAction}
						expensesHref={returnHref}
						parsed={wizard.preview?.parsed}
						deselected={wizard.skipIndexes}
						onRestart={wizard.restart}
					/>
				)}
			</div>
			<AlertDialog
				open={leaveOpen || sourceToChange !== null}
				onOpenChange={(open) => {
					if (!open) {
						setLeaveOpen(false);
						setSourceToChange(null);
					}
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t('leave.title')}</AlertDialogTitle>
						<AlertDialogDescription>{t('leave.description')}</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel className="min-h-11">{t('leave.keep')}</AlertDialogCancel>
						<AlertDialogAction
							variant="destructive"
							className="min-h-11"
							onClick={() => {
								if (sourceToChange) {
									wizard.chooseSource(sourceToChange);
									setSourceToChange(null);
								} else leave();
							}}
						>
							{t('leave.discard')}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
