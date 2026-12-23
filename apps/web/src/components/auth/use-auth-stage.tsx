import { useTranslations } from 'next-intl';
import { SofaSeats } from '@/components/entry/SofaSeats';
import type { StagePicture } from '@/components/entry/StagePhoto';
import { useInvitePreview } from '@/components/entry/use-invite-preview';
import type { AuthView } from './auth-form-shared';

/**
 * The upper half of the sign-in and the sign-up page: what the form asks for now, and with an
 * invitation the sofa of the flat and who sits on it.
 */
export function useAuthStage({
	view,
	inviteToken,
	title,
	photo,
	description,
}: {
	view: AuthView;
	/** '' without an invitation. */
	inviteToken: string;
	title: string;
	photo: StagePicture;
	description: string | undefined;
}) {
	const t = useTranslations('entry');
	const ta = useTranslations('auth');
	const preview = useInvitePreview(inviteToken || null);
	if (view === 'code') return { title: ta('code.title'), photo: 'mailbox' as const };
	if (view === 'reset-sent') return { title: t('reset.sentTitle'), photo: 'mailbox' as const };
	if (view === 'reset') {
		return { title: t('reset.title'), photo: 'keys' as const, description: t('reset.request') };
	}
	if (!inviteToken) return { title, photo, description };
	return {
		title,
		photo: 'sofa' as const,
		tall: true,
		photoOverlay: preview && <SofaSeats host={preview.inviterName} guest="" />,
		description: !preview
			? description
			: preview.inviterName
				? t('invite.guestTitle', { inviter: preview.inviterName, wgName: preview.wgName })
				: t('invite.guestTitleAnonymous', { wgName: preview.wgName }),
	};
}
