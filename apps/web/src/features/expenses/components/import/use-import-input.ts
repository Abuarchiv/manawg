'use client';

import { useLocale } from 'next-intl';
import { useRef, useState } from 'react';
import { captureException } from '@/core/infra/capture-client';
import { MAX_CSV_BYTES } from '@/features/expenses/import-body';
import { OcrInitializationError, runOcrOnImage } from '@/features/expenses/ocr';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import { decodeCsv, type ImportInputStatus, MAX_IMAGE_BYTES } from './import-wizard-types';

interface ImportInputCallbacks {
	/** The input is gone: drop everything derived from it and reset the import options. */
	onInputDiscarded: () => void;
	/** The input was edited by hand: drop everything derived from it. */
	onInputEdited: () => void;
	setError: (message: Message) => void;
	clearError: () => void;
}

/**
 * The wizard's input step: a CSV file, a screenshot run through OCR, or pasted text.
 * Each replacement bumps a run id, so a file read or OCR run still in flight discards
 * its late result instead of overwriting newer input.
 */
export function useImportInput({
	onInputDiscarded,
	onInputEdited,
	setError,
	clearError,
}: ImportInputCallbacks) {
	const locale = useLocale() as Locale;
	const [rawPayload, setRawPayload] = useState('');
	const [ocrRunning, setOcrRunning] = useState(false);
	const [inputStatus, setInputStatus] = useState<ImportInputStatus>('empty');
	const [pickedFileName, setPickedFileName] = useState<string | null>(null);
	const inputRunIdRef = useRef(0);

	function discardInput(): number {
		const runId = inputRunIdRef.current + 1;
		inputRunIdRef.current = runId;
		setRawPayload('');
		setOcrRunning(false);
		onInputDiscarded();
		return runId;
	}

	function beginInputReplacement(): number {
		const runId = discardInput();
		setInputStatus('reading');
		clearError();
		return runId;
	}

	/** Nothing of the pick can be used; the card asks for another file. */
	function failPick(message: Message): void {
		setPickedFileName(null);
		setInputStatus('error');
		setError(message);
	}

	/** Back to an empty input, as when another source is chosen. */
	function resetInput(): void {
		discardInput();
		setPickedFileName(null);
		setInputStatus('empty');
	}

	/** Typed or corrected text; only the text read from a picture still belongs to its file. */
	function setManualPayload(value: string, { keepFile }: { keepFile: boolean }): void {
		inputRunIdRef.current += 1;
		setRawPayload(value);
		if (!keepFile) setPickedFileName(null);
		onInputEdited();
		setInputStatus(value.trim() ? 'ready' : 'empty');
		clearError();
	}

	async function handleOcrFile(file: File): Promise<void> {
		const runId = beginInputReplacement();
		if (file.size > MAX_IMAGE_BYTES) {
			failPick({ key: 'expenses-import.input.errors.imageTooLarge' });
			return;
		}
		setPickedFileName(file.name);
		setOcrRunning(true);
		try {
			const text = await runOcrOnImage(file, undefined, { locale });
			if (inputRunIdRef.current !== runId) return;
			if (!text.trim()) {
				failPick({ key: 'expenses-import.input.errors.ocrFailed' });
				return;
			}
			setRawPayload(text);
			setInputStatus('ready');
		} catch (err) {
			if (inputRunIdRef.current !== runId) return;
			captureException(err, { action: 'importOcr' });
			failPick({
				key:
					err instanceof OcrInitializationError
						? err.requiresReload
							? 'expenses-import.input.errors.ocrNeedsReload'
							: 'expenses-import.input.errors.ocrInit'
						: 'expenses-import.input.errors.ocrFailed',
			});
		} finally {
			if (inputRunIdRef.current === runId) {
				setOcrRunning(false);
			}
		}
	}

	function handleCsvFile(file: File): void {
		const runId = beginInputReplacement();
		if (file.size > MAX_CSV_BYTES) {
			failPick({ key: 'expenses-import.input.errors.csvTooLarge' });
			return;
		}
		setPickedFileName(file.name);
		void file
			.arrayBuffer()
			.then((buffer) => {
				const text = decodeCsv(buffer);
				if (inputRunIdRef.current !== runId) return;
				if (!text.trim()) {
					failPick({ key: 'expenses-import.errors.emptyPayload' });
					return;
				}
				setRawPayload(text);
				setInputStatus('ready');
			})
			.catch(() => {
				if (inputRunIdRef.current !== runId) return;
				failPick({ key: 'expenses-import.input.errors.fileUnreadable' });
			});
	}

	return {
		rawPayload,
		ocrRunning,
		inputStatus,
		setInputStatus,
		pickedFileName,
		resetInput,
		setManualPayload,
		handleOcrFile,
		handleCsvFile,
	};
}

export type ImportInput = ReturnType<typeof useImportInput>;
