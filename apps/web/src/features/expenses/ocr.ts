import { type Locale, ocrLanguages } from '@/shared/i18n/locale';

export { parseOcrText, parseReceipt } from './receipt';

// The worker, core and models are served from public/tesseract (scripts/copy-tesseract-assets.mjs).
// tesseract.js starts the worker from a blob URL, where a relative path would not resolve, so the
// paths must be absolute. Outside a browser (unit tests) there is no origin to prepend.
function assetPaths() {
	const base = `${globalThis.location?.origin ?? ''}/tesseract`;
	return {
		workerPath: `${base}/worker.min.js`,
		corePath: base,
		langPath: `${base}/lang`,
	};
}

export interface OcrRunner {
	recognize(input: Blob | File): Promise<string>;
}

interface TesseractWorkerLike {
	recognize: (image: unknown) => Promise<{ data: { text: string } }>;
	terminate: () => Promise<void>;
}

interface TesseractWorkerOptions {
	workerPath: string;
	corePath: string;
	langPath: string;
	errorHandler: (error: unknown) => void;
}

interface TesseractModuleLike {
	createWorker: (
		langs: string,
		oem?: number,
		options?: TesseractWorkerOptions,
	) => Promise<TesseractWorkerLike>;
}

interface OcrRuntimeOptions {
	/** The interface language; it picks the recognition models. German when omitted. */
	locale?: Locale;
	loadTesseract?: () => Promise<TesseractModuleLike>;
	initTimeoutMs?: number;
	recognitionTimeoutMs?: number;
}

export class OcrInitializationError extends Error {
	readonly requiresReload: boolean;

	constructor(requiresReload: boolean, cause: unknown) {
		super('OCR engine initialization failed.', { cause });
		this.name = 'OcrInitializationError';
		this.requiresReload = requiresReload;
	}
}

const OCR_INIT_TIMEOUT_MS = 30_000;
const OCR_RECOGNITION_TIMEOUT_MS = 20_000;

// Tesseract.js exposes no handle before init settles; keep one pending initializer and terminate late handles, with reload as recovery if it never settles.
let pendingWorkerInitialization: Promise<TesseractWorkerLike> | null = null;

async function loadTesseract(): Promise<TesseractModuleLike> {
	// The bundler may expose the CommonJS module either directly or under `default`.
	const mod = (await import(/* webpackChunkName: "tesseract" */ 'tesseract.js')) as unknown as
		| TesseractModuleLike
		| { default: TesseractModuleLike };
	return 'createWorker' in mod ? mod : mod.default;
}
async function terminateWorker(worker: TesseractWorkerLike): Promise<void> {
	try {
		await worker.terminate();
	} catch {
		// Termination is best-effort after a failed or completed OCR job.
	}
}

function toOcrError(reason: unknown): Error {
	if (reason instanceof Error) return reason;
	if (typeof reason === 'string') return new Error(reason);
	if (typeof reason === 'object' && reason !== null && 'message' in reason) {
		return new Error(String(reason.message));
	}
	return new Error('OCR worker failed.');
}

function withTimeout<T>(
	operation: Promise<T>,
	timeoutMs: number,
	message: string,
	onTimeout: () => void,
): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<never>((_, reject) => {
		timer = setTimeout(() => {
			onTimeout();
			reject(new Error(message));
		}, timeoutMs);
	});
	return Promise.race([operation, timeout]).finally(() => {
		if (timer !== undefined) clearTimeout(timer);
	});
}

export async function runOcrOnImage(
	file: Blob | File,
	runner?: OcrRunner,
	runtime: OcrRuntimeOptions = {},
): Promise<string> {
	if (runner) return runner.recognize(file);
	if (pendingWorkerInitialization) {
		throw new OcrInitializationError(true, new Error('OCR initialization is still pending.'));
	}

	let initializationAbandoned = false;
	let rejectWorkerError!: (reason: Error) => void;
	const workerError = new Promise<never>((_, reject) => {
		rejectWorkerError = reject;
	});
	const workerPromise = (runtime.loadTesseract ?? loadTesseract)().then((tesseract) => {
		if (initializationAbandoned) throw new Error('OCR initialization was abandoned.');
		return tesseract.createWorker(ocrLanguages(runtime.locale ?? 'de'), undefined, {
			...assetPaths(),
			errorHandler: (reason) => {
				initializationAbandoned = true;
				rejectWorkerError(toOcrError(reason));
			},
		});
	});
	pendingWorkerInitialization = workerPromise;
	void workerPromise.then(
		async (lateWorker) => {
			if (initializationAbandoned) await terminateWorker(lateWorker);
			if (pendingWorkerInitialization === workerPromise) pendingWorkerInitialization = null;
		},
		() => {
			if (pendingWorkerInitialization === workerPromise) pendingWorkerInitialization = null;
		},
	);

	let worker: TesseractWorkerLike | null = null;
	try {
		try {
			worker = await withTimeout(
				Promise.race([workerPromise, workerError]),
				runtime.initTimeoutMs ?? OCR_INIT_TIMEOUT_MS,
				'OCR engine initialization timed out.',
				() => {
					initializationAbandoned = true;
				},
			);
		} catch (error) {
			throw new OcrInitializationError(pendingWorkerInitialization === workerPromise, error);
		}
		const { data } = await withTimeout(
			Promise.race([worker.recognize(file), workerError]),
			runtime.recognitionTimeoutMs ?? OCR_RECOGNITION_TIMEOUT_MS,
			'OCR recognition timed out.',
			() => {
				initializationAbandoned = true;
			},
		);
		return data.text;
	} finally {
		initializationAbandoned = true;
		if (worker) await terminateWorker(worker);
	}
}
