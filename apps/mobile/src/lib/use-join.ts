import { useCallback, useState } from 'react';
import { joinErrorMessage } from '@/core/infra/join-flow';
import type { Message } from '@/shared/i18n/message';
import { ApiError, api, errorCode } from '~/lib/api';
import { shareCodeOf, writeError } from '~/lib/api-errors';
import { sameBody } from '~/lib/idempotent';
import { useSession } from '~/lib/session';
import { trackJoinFailed } from '~/lib/telemetry';
import { useIdempotent } from '~/lib/use-idempotent';

/** Joins the flat of an invitation and opens it, also for somebody who is in it already. */
export function useJoin() {
	const { refresh } = useSession();
	const idempotent = useIdempotent();
	const [busy, setBusy] = useState(false);
	/** The flat the account is in now; it opens as soon as the list of flats is loaded again. */
	const [joined, setJoined] = useState<string | null>(null);
	const [error, setError] = useState<Message | 'native.nameMissing' | 'native.textBlocked' | null>(
		null,
	);

	const openFlat = useCallback(
		async (code: string) => {
			setBusy(true);
			setJoined(code);
			await refresh(code);
			setBusy(false);
		},
		[refresh],
	);

	async function join(token: string, name: string): Promise<void> {
		if (!name.trim()) return setError('native.nameMissing');
		setBusy(true);
		setError(null);
		let code = '';
		try {
			const { wg } = await api<{ wg: { shareCode: string } }>(`/api/wg/invites/${token}`);
			code = wg.shareCode;
			const body = { name: name.trim(), inviteToken: token };
			await idempotent('join', sameBody(body), (idempotencyKey) =>
				api(`/api/wg/${encodeURIComponent(wg.shareCode)}/members`, {
					method: 'POST',
					body,
					idempotencyKey,
				}),
			);
			await openFlat(code);
		} catch (cause) {
			// Joined before, for example when the answer to the first tap got lost.
			const own = errorCode(cause) === 'already_joined' ? code : shareCodeOf(cause);
			if (own) {
				await openFlat(own);
			} else {
				// Without a session the person signs in first and joins after.
				if (errorCode(cause) !== 'auth_required') trackJoinFailed(errorCode(cause));
				const status = cause instanceof ApiError ? cause.status : 500;
				setError(writeError(errorCode(cause), joinErrorMessage(status, errorCode(cause))));
			}
		} finally {
			setBusy(false);
		}
	}

	return { join, openFlat, joined, busy, error, setError };
}
