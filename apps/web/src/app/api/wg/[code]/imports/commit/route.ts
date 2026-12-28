import { NextResponse } from 'next/server';
import { z } from 'zod';
import { TransactionAbort } from '@/core/db/transaction-abort';
import { isWgAdmin } from '@/core/guards/admin';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { badRequest, rateLimitResponse } from '@/core/http/api-errors';
import { requestLocale } from '@/core/i18n/request-locale';
import { readIdempotencyKey, setReplayWarning } from '@/core/idempotency-store';
import { checkRateLimit, importCommitLimiter } from '@/core/rate-limit';
import { persistWarningOrDrop } from '@/core/replay-warning';
import {
	MAX_CSV_BYTES,
	MAX_IMPORT_ROWS,
	MAX_OCR_BYTES,
	readImportJsonBody,
} from '@/features/expenses/import-body';
import { importMemberMappingSchema } from '@/features/expenses/import-member-mapping-schema';
import { findMappingConflicts } from '@/features/expenses/import-parsers';
import { commitImport } from '@/features/expenses/server/import-commit';
import { hashPayload } from '@/features/expenses/server/import-hash';
import { parseImportSource } from '../parse-source';

const commitSchema = z.object({
	source: z.enum(['splitwise_csv', 'splid_csv', 'tricount_csv', 'settleup_csv', 'ocr_text']),
	payload: z.string().min(1),
	memberMapping: importMemberMappingSchema(z.string().uuid().nullable()),
	previewPayloadHash: z.string().optional(),
	skipDuplicates: z.boolean().optional().default(true),
	skipIndexes: z.array(z.number().int().min(0)).optional().default([]),
});

export const POST = withWgRoute('imports/commit', async (req, { code }) => {
	// Authenticate before reading the body (up to MAX_CSV_BYTES).
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const { wg, member } = auth;

	const raw = await readImportJsonBody(req);
	if (!raw.ok) return badRequest(raw.error);
	const parsedBody = commitSchema.safeParse(raw.value);
	if (!parsedBody.success) return badRequest('invalid_body');
	const { source, payload, memberMapping, previewPayloadHash, skipDuplicates, skipIndexes } =
		parsedBody.data;

	const payloadSize = Buffer.byteLength(payload, 'utf8');
	const limit = source === 'ocr_text' ? MAX_OCR_BYTES : MAX_CSV_BYTES;
	if (payloadSize > limit) return badRequest('payload_too_large');
	const payloadHash = hashPayload(payload, wg.currency);
	if (skipIndexes.length > 0 && previewPayloadHash === undefined) {
		return badRequest('preview_hash_required');
	}

	try {
		// A re-submitted commit (double click, retry after a client timeout) must replay the
		// same result: with skipDuplicates false nothing else keeps the expenses from being
		// inserted twice. The scope holds WG and member, so a key never reaches another member.
		const scope = `import-commit:${wg.id}:${member.memberId}`;
		const key = readIdempotencyKey(req);
		const outcome = await commitImport({ scope, key }, async () => {
			// After the replay lookup: a flat that changed its currency must not turn the retry of a
			// committed import into an error.
			if (previewPayloadHash !== undefined && previewPayloadHash !== payloadHash) {
				return { stop: badRequest('payload_changed') };
			}

			const limited = rateLimitResponse(
				await checkRateLimit(importCommitLimiter, `import-commit:${wg.id}:${member.memberId}`),
			);
			if (limited) return { stop: limited };

			const ui = requestLocale(req);
			const { expenses: parsedExpenses, rejected } = parseImportSource(
				source,
				payload,
				wg.currency,
				ui,
			);
			// A parse that stopped at the row limit must never be committed truncated.
			if (parsedExpenses.length > MAX_IMPORT_ROWS || rejected.length > MAX_IMPORT_ROWS) {
				return { stop: badRequest('too_many_rows') };
			}
			if (parsedExpenses.length === 0) return { stop: badRequest('empty_payload') };
			if (skipIndexes.some((index) => index >= parsedExpenses.length)) {
				return { stop: badRequest('invalid_skip_indexes') };
			}

			const skipSet = new Set(skipIndexes);
			const conflicts = findMappingConflicts(
				parsedExpenses.filter((_expense, index) => !skipSet.has(index)),
				memberMapping,
			);
			if (conflicts.length > 0) {
				return {
					stop: NextResponse.json({ error: 'mapping_incomplete', conflicts }, { status: 400 }),
				};
			}
			return {
				input: {
					wg,
					source: source === 'ocr_text' ? ('ocr_screenshot' as const) : source,
					importedByMemberId: member.memberId,
					importedByName: member.name,
					mayRecordForOthers: await isWgAdmin(wg.id, member.memberId),
					expenses: parsedExpenses.map((parsed, index) => ({ parsed, skip: skipSet.has(index) })),
					mapping: memberMapping,
					skipDuplicates,
					rawPayloadHash: payloadHash,
					ui,
				},
			};
		});
		if (outcome.kind === 'stopped') return outcome.response;
		const { result } = outcome;
		if (outcome.kind === 'committed' && key && result.warning !== null) {
			const target = {
				match: [{ path: ['importId'], equals: result.importId }],
				warningPath: ['warning'],
				replaces: [null, result.warning],
			};
			const warning = await persistWarningOrDrop('[imports/commit]', result.warning, (w) =>
				setReplayWarning(scope, key, target, w),
			);
			return NextResponse.json({ ...result, warning });
		}
		return NextResponse.json(result);
	} catch (err) {
		if (err instanceof TransactionAbort && err.code === 'member_not_in_wg') {
			return badRequest('member_not_in_wg');
		}
		throw err;
	}
});
