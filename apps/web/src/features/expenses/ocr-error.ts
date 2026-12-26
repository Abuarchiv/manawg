// Apart from ocr.ts, which loads on demand and takes the receipt parser with it.

export class OcrInitializationError extends Error {
	readonly requiresReload: boolean;

	constructor(requiresReload: boolean, cause: unknown) {
		super('OCR engine initialization failed.', { cause });
		this.name = 'OcrInitializationError';
		this.requiresReload = requiresReload;
	}
}

/** The message for a picture that could not be read. */
export function ocrErrorKey(err: unknown) {
	if (!(err instanceof OcrInitializationError)) return 'expenses-import.input.errors.ocrFailed';
	return err.requiresReload
		? 'expenses-import.input.errors.ocrNeedsReload'
		: 'expenses-import.input.errors.ocrInit';
}
