import 'server-only';
import { createHash } from 'node:crypto';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';

/**
 * Fingerprint of the uploaded file that binds a preview to the commit that
 * follows it: the skip indexes the user picked only mean anything for the exact
 * payload they saw.
 *
 * Rows without a currency are read in the flat's, so a preview does not survive a change of it.
 * A euro flat's fingerprint is that of the payload alone.
 *
 * Lives in its own module because the preview route needs nothing else from the
 * import; importing it from `import-commit` would pull the database and the
 * transaction pool in behind it.
 */
export function hashPayload(payload: string, currency: string): string {
	const hash = createHash('sha256').update(payload, 'utf8');
	if (currency !== DEFAULT_CURRENCY) hash.update(`\0${currency}`);
	return hash.digest('hex');
}
