import { useState } from 'react';
import { Share } from 'react-native';
import { api } from '~/lib/api';
import { type NativeKey, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

/**
 * Creates an invite link and hands it to the share sheet of the phone. The caller shows a failure
 * itself, because a notice of the app would stay hidden behind an open sheet.
 */
export function useInvite() {
	const t = useT();
	const flat = useFlat();
	const idempotent = useIdempotent();
	const [inviting, setInviting] = useState(false);
	const [error, setError] = useState<NativeKey | null>(null);

	async function invite() {
		if (inviting) return;
		setInviting(true);
		setError(null);
		try {
			const { url } = await idempotent('invite', sameBody({}), (idempotencyKey, body) =>
				api<{ url: string }>(flatPath(flat, 'invites'), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			await Share.share({ message: t('native.invite', { name: flat.name, url }) });
		} catch {
			setError('native.inviteFailed');
		} finally {
			setInviting(false);
		}
	}

	return { invite, inviting, error };
}
