import { useState } from 'react';
import { Share } from 'react-native';
import { useSnackbar } from '~/components/snackbar';
import { api } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

/** Creates an invite link and hands it to the share sheet of the phone. */
export function useInvite() {
	const t = useT();
	const flat = useFlat();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const [inviting, setInviting] = useState(false);

	async function invite() {
		if (inviting) return;
		setInviting(true);
		try {
			const { url } = await idempotent('invite', flat.code, (idempotencyKey) =>
				api<{ url: string }>(flatPath(flat, 'invites'), {
					method: 'POST',
					body: {},
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			await Share.share({ message: t('native.invite', { name: flat.name, url }) });
		} catch {
			show({ text: t('native.inviteFailed') });
		} finally {
			setInviting(false);
		}
	}

	return { invite, inviting };
}
