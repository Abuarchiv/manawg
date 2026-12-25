'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import { createIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { MAX_CSV_BYTES } from '@/features/expenses/import-body';
import {
	type ImportOperation,
	importActionErrorMessage,
	type RecoveryAction,
	recoveryActionFor,
} from '@/features/expenses/import-errors';
import type { RejectedRow } from '@/features/expenses/import-parsers';
import type { Message } from '@/shared/i18n/message';
import { type ImportSourceKind, SOURCE_KEYS } from './ImportSourcePicker';
import {
	type CommitResponse,
	IMPORT_STEPS,
	type ImportStep,
	MAX_IMAGE_BYTES,
	mergeMemberMapping,
	namesInPreview,
	type PreviewResponse,
	payloadKey,
	rowsWithSkippedNames,
	SKIP_NAME,
} from './import-wizard-types';
import { useImportInput } from './use-import-input';

const PREVIEW_FAILED: Message = { key: 'expenses-import.errors.failedPreview' };
const IMPORT_FAILED: Message = { key: 'expenses-import.errors.failedImport' };

/** State and actions of the five-step expense import: source, input, mapping, preview, result. */
export function useImportWizard() {
	const { wg, members, identity } = useWg();
	const encodedCode = encodeURIComponent(wg.shareCode);
	const [step, setStep] = useState<ImportStep>('source');
	const [source, setSource] = useState<ImportSourceKind | null>(null);
	const [preview, setPreview] = useState<PreviewResponse | null>(null);
	const [mapping, setMapping] = useState<Record<string, string | null>>({});
	const previewPayloadRef = useRef<string | null>(null);
	const [mappingValidated, setMappingValidated] = useState(false);
	const [skipIndexes, setSkipIndexes] = useState<Set<number>>(new Set());
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<Message | null>(null);
	// Reasons per row when the file has no readable row at all, shown with the error.
	const [unreadableRows, setUnreadableRows] = useState<readonly RejectedRow[]>([]);
	const [commitState, setCommitState] = useState<'idle' | 'pending' | 'done' | 'error'>('idle');
	const [commitResult, setCommitResult] = useState<CommitResponse | null>(null);
	const [skipDuplicates, setSkipDuplicates] = useState(true);
	const [recoveryAction, setRecoveryAction] = useState<RecoveryAction | null>(null);
	const commitAttemptRef = useRef<{ signature: string; key: string } | null>(null);

	function clearImportError(): void {
		setError(null);
		setRecoveryAction(null);
		setUnreadableRows([]);
	}

	/** Everything derived from the current input: preview, mapping, selection, result. */
	function discardDerivedState(): void {
		setPreview(null);
		setMapping({});
		setMappingValidated(false);
		setSkipIndexes(new Set());
		previewPayloadRef.current = null;
		setCommitState('idle');
		setCommitResult(null);
	}

	const input = useImportInput({
		onInputDiscarded: () => {
			discardDerivedState();
			setSkipDuplicates(true);
		},
		onInputEdited: discardDerivedState,
		setError,
		clearError: clearImportError,
	});
	const { rawPayload } = input;
	/** A file is exchanged for another one; pasted text and what a picture gave are corrected. */
	const fileChosen = source !== 'ocr_screenshot' && input.pickedFileName !== null;

	useEffect(() => {
		if (!error) return;
		// The tapped button may leave the page with the refusal, so the focus moves to the reason.
		const note = document.getElementById('import-error');
		note?.focus({ preventScroll: true });
		note?.scrollIntoView({ block: 'center' });
	}, [error]);

	// Import assigns expenses to a member (moved-out members are not offered
	// as targets). Historic names in the CSV still resolve by name.
	const memberOptions = useMemo(
		() => members.filter((m) => m.active).map((m) => ({ id: m.id, name: m.name })),
		[members],
	);
	const namesNeedingMapping = useMemo(() => namesInPreview(preview), [preview]);
	// Rows naming someone chosen as skip stay skipped whatever the toggles say.
	const effectiveSkipIndexes = useMemo(
		() => new Set([...skipIndexes, ...rowsWithSkippedNames(preview, mapping)]),
		[skipIndexes, preview, mapping],
	);
	const commitRecoveryAction =
		commitResult?.errors
			.map((item) => recoveryFor(item.reason, 'commit'))
			.find((action) => action !== null) ?? null;

	function recoveryFor(reason: string, operation: ImportOperation): RecoveryAction | null {
		const action = recoveryActionFor(reason, operation);
		return action?.kind === 'input' && fileChosen
			? { ...action, label: { key: 'expenses-import.input.csv.change' } }
			: action;
	}

	function showImportError(operation: ImportOperation, reason: string, prefix?: Message): void {
		const detail = importActionErrorMessage(reason);
		setError(
			prefix ? { key: 'common.errors.withSubject', values: { subject: prefix, detail } } : detail,
		);
		setRecoveryAction(recoveryFor(reason, operation));
	}

	async function submitPreview(): Promise<void> {
		if (!source) return;
		const payloadSize = new Blob([rawPayload]).size;
		const limit = source === 'ocr_screenshot' ? MAX_IMAGE_BYTES : MAX_CSV_BYTES;
		if (payloadSize > limit) {
			input.setInputStatus('error');
			showImportError('preview', 'payload_too_large');
			return;
		}
		setBusy(true);
		clearImportError();
		const res = await apiFetch<PreviewResponse>(`/api/wg/${encodedCode}/imports/preview`, {
			method: 'POST',
			memberId: identity.memberId,
			body: JSON.stringify({
				source: payloadKey(source),
				payload: rawPayload,
			}),
		});
		setBusy(false);
		if (!res.ok) {
			if (res.error === 'payload_too_large') input.setInputStatus('error');
			showImportError('preview', res.error, PREVIEW_FAILED);
			return;
		}
		// Without a recognised expense the mapping step would be empty and claim both
		// "all names recognised" and "no names recognised".
		if (res.data.parsed.length === 0) {
			const rejected = res.data.rejected ?? [];
			showImportError(
				'preview',
				rejected.length > 0 ? 'rows_unreadable' : 'empty_payload',
				PREVIEW_FAILED,
			);
			// Mostly the file of another app, so the message names the one that was chosen.
			if (rejected.length === 0 && fileChosen)
				setError({
					key: 'expenses-import.errors.noneFromSource',
					values: { source: { key: `expenses-import.source.${SOURCE_KEYS[source]}.title` } },
				});
			setUnreadableRows(rejected);
			return;
		}
		setPreview(res.data);
		setMapping((previous) => mergeMemberMapping(res.data.memberMapping, previous));
		setMappingValidated(false);
		if (previewPayloadRef.current !== rawPayload) {
			// The single lines of a receipt start unchecked, so only its total is imported.
			setSkipIndexes(
				new Set(res.data.parsed.flatMap((row, index) => (row.unselected ? [index] : []))),
			);
		}
		previewPayloadRef.current = rawPayload;
		input.setInputStatus('ready');
		clearImportError();
		setStep('mapping');
	}

	async function submitCommit(): Promise<void> {
		if (!source || !preview) return;
		const commitBody = {
			source: payloadKey(source),
			payload: rawPayload,
			previewPayloadHash: preview.payloadHash,
			memberMapping: Object.fromEntries(
				Object.entries(mapping).map(([name, id]) => [name, id === SKIP_NAME ? null : id]),
			),
			skipDuplicates,
			skipIndexes: Array.from(effectiveSkipIndexes),
		};
		const signature = JSON.stringify(commitBody);
		if (commitAttemptRef.current?.signature !== signature) {
			const key = createIdempotencyKey();
			if (!key) {
				setError({ key: 'expenses-import.errors.keyUnavailable' });
				return;
			}
			commitAttemptRef.current = { signature, key };
		}
		setBusy(true);
		setCommitState('pending');
		clearImportError();
		const res = await apiFetch<CommitResponse>(`/api/wg/${encodedCode}/imports/commit`, {
			method: 'POST',
			memberId: identity.memberId,
			headers: { 'Idempotency-Key': commitAttemptRef.current.key },
			body: signature,
		});
		setBusy(false);
		if (!res.ok) {
			if (res.error === 'payload_too_large') input.setInputStatus('error');
			setCommitState('error');
			showImportError('commit', res.error, IMPORT_FAILED);
			return;
		}
		commitAttemptRef.current = null;
		setCommitResult(res.data);
		setCommitState('done');
		setStep('commit');
	}

	function applyRecoveryAction(action: RecoveryAction): void {
		clearImportError();
		switch (action.kind) {
			case 'retry_preview':
				void submitPreview();
				return;
			case 'retry_commit':
				void submitCommit();
				return;
			case 'mapping':
				setStep('mapping');
				return;
			case 'preview':
				setStep('preview');
				return;
			case 'input':
				discardDerivedState();
				setStep('input');
				// After rendering (and focusing the step heading), open the files or jump to the text.
				requestAnimationFrame(() => {
					if (fileChosen) {
						document.getElementById('import-csv-file')?.click();
						return;
					}
					const field = document.getElementById(
						source === 'ocr_screenshot' ? 'import-ocr' : 'import-csv-textarea',
					);
					const details = field?.closest('details');
					if (details) details.open = true;
					field?.focus();
				});
				return;
		}
	}

	function toggleSkip(index: number): void {
		const next = new Set(skipIndexes);
		if (next.has(index)) next.delete(index);
		else next.add(index);
		setSkipIndexes(next);
	}

	function updateMapping(name: string, memberId: string | null): void {
		setMapping((prev) => ({ ...prev, [name]: memberId }));
	}

	// A mapping only counts when it points at an active member (the commit rejects others)
	// or deliberately leaves the name's rows out.
	const isMapped = (name: string) =>
		mapping[name] === SKIP_NAME || memberOptions.some((member) => member.id === mapping[name]);
	const allMapped = namesNeedingMapping.every(isMapped);

	function continueFromMapping(): void {
		if (!allMapped) {
			setMappingValidated(true);
			// After rendering, jump to the first open name (focus scrolls it into view).
			const firstOpen = namesNeedingMapping.findIndex((name) => !isMapped(name));
			requestAnimationFrame(() => document.getElementById(`import-map-${firstOpen}`)?.focus());
			return;
		}
		setMappingValidated(false);
		setStep('preview');
	}

	/** An export can be read as the one of another app, only a picture and an export exclude each other. */
	const losesInput = (value: ImportSourceKind) =>
		rawPayload !== '' &&
		value !== source &&
		(value === 'ocr_screenshot' || source === 'ocr_screenshot');

	function chooseSource(value: ImportSourceKind): void {
		if (value !== source) {
			if (rawPayload === '' || losesInput(value)) input.resetInput();
			else discardDerivedState();
			setBusy(false);
		}
		setSource(value);
		setStep('input');
		clearImportError();
	}

	/** Back to the first step with nothing left of the last import. */
	function restart(): void {
		input.resetInput();
		discardDerivedState();
		setSource(null);
		setStep('source');
		clearImportError();
	}

	/** Step navigation by the Back buttons. */
	function goTo(next: ImportStep): void {
		clearImportError();
		setStep(next);
	}

	return {
		encodedCode,
		step,
		stepNumber: IMPORT_STEPS.indexOf(step) + 1,
		source,
		input,
		fileChosen,
		preview,
		conflicts: preview?.conflicts ?? [],
		mapping,
		mappingValidated,
		memberOptions,
		namesNeedingMapping,
		skipIndexes: effectiveSkipIndexes,
		selectedCount: (preview?.parsed.length ?? 0) - effectiveSkipIndexes.size,
		skipDuplicates,
		setSkipDuplicates,
		busy,
		error,
		unreadableRows,
		recoveryAction,
		commitState,
		commitResult,
		commitRecoveryAction,
		submitPreview,
		submitCommit,
		applyRecoveryAction,
		toggleSkip,
		updateMapping,
		continueFromMapping,
		losesInput,
		chooseSource,
		restart,
		goTo,
	};
}

export type ImportWizardState = ReturnType<typeof useImportWizard>;
