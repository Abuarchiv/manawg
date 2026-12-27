import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { type InvitePreview, isInviteToken } from '@/core/utils/invite-token';
import type { MessageKey } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { EntryLayout } from '~/components/entry-layout';
import { PlateButton } from '~/components/plate-button';
import { Button, ErrorText, Field, Typography } from '~/components/ui';
import { ApiError, api } from '~/lib/api';
import { shareCodeOf } from '~/lib/api-errors';
import { useT } from '~/lib/i18n';
import { savePendingInvite } from '~/lib/pending-invite';
import { useSession } from '~/lib/session';
import { FIELD, useColors } from '~/lib/theme';
import { useJoin } from '~/lib/use-join';

/** Why an invitation leads nowhere; null when it was only not possible to check it. */
function deadReason(error: unknown, signedIn: boolean): MessageKey | null {
	if (!(error instanceof ApiError)) return null;
	if (error.status === 410) return 'entry.errors.inviteExpired';
	if (error.status !== 404) return null;
	return signedIn ? 'entry.errors.inviteInvalid' : 'entry.errors.inviteUnavailable';
}

/** The page behind an invitation link, for everybody who opens one: guest, new account or flatmate. */
export default function Invite() {
	const t = useT();
	const { token } = useLocalSearchParams<{ token: string }>();
	const { state } = useSession();
	const router = useRouter();
	const colors = useColors();
	const signedIn = state.status === 'signedIn';
	const usable = isInviteToken(token);
	const preview = useQuery({
		queryKey: ['invite', token, 'preview'],
		queryFn: () => api<InvitePreview>(`/api/wg/invites/${token}/preview`),
		enabled: usable,
	});
	// Only this answer counts for an account: it knows a flatmate even when the link is used up.
	const lookup = useQuery({
		queryKey: ['invite', token, 'lookup'],
		queryFn: () => api<{ wg: { name: string } }>(`/api/wg/invites/${token}`),
		enabled: usable && signedIn,
	});
	const account = useQuery({
		queryKey: ['account-name'],
		queryFn: () => api<{ name: string | null }>('/api/auth/identities'),
		enabled: signedIn,
	});
	const [entered, setEntered] = useState<string | null>(null);
	const own = shareCodeOf(lookup.error);
	const { join, openFlat, joined, busy, error, setError } = useJoin();
	const flat = state.status === 'signedIn' ? state.flat : null;
	const opened = joined !== null && flat?.code === joined;

	useEffect(() => {
		if (own) void openFlat(own);
	}, [own, openFlat]);
	useEffect(() => {
		if (opened) router.dismissTo('/');
	}, [opened, router]);

	function leave() {
		if (router.canGoBack()) router.back();
		else router.dismissTo(!signedIn ? '/sign-in' : flat ? '/' : '/flats');
	}

	const check = signedIn ? lookup : preview;
	const dead = usable ? deadReason(check.error, signedIn) : 'entry.errors.inviteInvalid';
	if (dead) {
		return (
			<EntryLayout title={t('entry.invite.invalidTitle')} plate="sandal">
				<Typography accessibilityRole="alert">{t(dead)}</Typography>
				<Button
					size="large"
					variant="secondary"
					label={t(signedIn ? 'entry.invite.toFlats' : 'entry.start.titleSignIn')}
					onPress={leave}
				/>
			</EntryLayout>
		);
	}
	// Joined, but the list of flats did not load: the button tries that again.
	const stuck = joined !== null && !opened && !busy;
	if (stuck || (check.error && !own)) {
		return (
			<EntryLayout title={t('entry.invite.heading')} plate="sandal" onBack={leave}>
				<ErrorText>{t(stuck ? 'entry.public.loadFailed' : 'entry.invite.checkFailed')}</ErrorText>
				<PlateButton
					label={t('entry.invite.recheck')}
					busy={check.isFetching}
					onPress={() => void (stuck ? openFlat(joined) : check.refetch())}
				/>
			</EntryLayout>
		);
	}
	const wgName = check.data && (preview.data?.wgName ?? lookup.data?.wg.name);
	if (!wgName || joined) {
		return (
			<EntryLayout title={t('entry.invite.heading')} plate="sandal">
				<ActivityIndicator
					accessibilityLabel={t('entry.invite.checking')}
					color={colors.foreground}
					style={{ minHeight: FIELD }}
				/>
			</EntryLayout>
		);
	}
	const inviter = preview.data?.inviterName;
	const title = inviter
		? t('entry.invite.guestTitle', { inviter, wgName })
		: t('entry.invite.guestTitleAnonymous', { wgName });

	if (!signedIn) {
		const signIn = async (mode: 'register' | 'sign-in') => {
			await savePendingInvite(token);
			router.push({ pathname: '/sign-in', params: { mode } });
		};
		return (
			<EntryLayout
				title={title}
				hint={t('entry.invite.guestReason')}
				plate="sandal"
				{...(router.canGoBack() ? { onBack: leave } : {})}
			>
				<PlateButton label={t('entry.invite.joinFlat')} onPress={() => void signIn('register')} />
				<Typography variant="meta" color="mutedForeground" style={{ textAlign: 'center' }}>
					{t('entry.invite.accountNext')}
				</Typography>
				<Button
					variant="plain"
					label={t('entry.invite.haveAccount')}
					onPress={() => void signIn('sign-in')}
				/>
			</EntryLayout>
		);
	}

	const name = entered ?? account.data?.name ?? '';
	const submit = () => void join(token, name);
	return (
		<EntryLayout title={title} hint={t('entry.invite.joinBody')} plate="sandal" onBack={leave}>
			<Field
				label={t('native.nameInFlat')}
				placeholder={t('entry.start.displayNamePlaceholder')}
				value={name}
				onChangeText={(text) => {
					setEntered(text);
					setError(null);
				}}
				maxLength={MEMBER_NAME_MAX_LENGTH}
				returnKeyType="go"
				onSubmitEditing={submit}
			/>
			<ErrorText>{error ? t(error) : null}</ErrorText>
			<PlateButton label={t('entry.invite.join')} busy={busy} onPress={submit} />
		</EntryLayout>
	);
}
