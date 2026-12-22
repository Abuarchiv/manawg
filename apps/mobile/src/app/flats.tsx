import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { joinErrorMessage } from '@/core/infra/join-flow';
import { extractInviteToken } from '@/core/utils/invite-token';
import type { Message } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH, WG_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { Button, Card, ErrorText, Field, Icon, Row, Typography } from '~/components/ui';
import { ApiError, api, errorCode } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { useSession } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';

type Mode = 'choose' | 'create' | 'join';

export default function Flats() {
	const t = useT();
	const colors = useColors();
	const { state, openFlat, signOut } = useSession();
	const [mode, setMode] = useState<Mode>('choose');
	const [signOutFailed, setSignOutFailed] = useState(false);
	const flats = state.status === 'signedIn' ? state.flats : [];

	return (
		<SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
			<KeyboardAvoidingView
				style={{ flex: 1 }}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			>
				<ScrollView
					keyboardShouldPersistTaps="handled"
					contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }}
				>
					{mode === 'create' ? <CreateFlat onBack={() => setMode('choose')} /> : null}
					{mode === 'join' ? <JoinFlat onBack={() => setMode('choose')} /> : null}
					{mode === 'choose' ? (
						<>
							<Typography variant="title" accessibilityRole="header">
								{t('entry.start.titleChoose')}
							</Typography>
							<Typography variant="meta" color="mutedForeground">
								{flats.length > 0
									? t('entry.start.descChooseSome')
									: t('entry.start.descChooseNone')}
							</Typography>
							{flats.length > 0 ? (
								<Card>
									{flats.map((flat, index) => (
										<Pressable
											key={flat.id}
											accessibilityRole="button"
											onPress={() => openFlat(flat)}
										>
											<Row first={index === 0}>
												<Typography style={{ flex: 1 }}>{flat.name}</Typography>
												<Icon
													name={{
														ios: 'chevron.right',
														android: 'chevron_right',
														web: 'chevron_right',
													}}
													size={16}
													color="mutedForeground"
												/>
											</Row>
										</Pressable>
									))}
								</Card>
							) : null}
							<Button
								variant={flats.length > 0 ? 'outline' : 'primary'}
								label={t('entry.start.createNew')}
								onPress={() => setMode('create')}
							/>
							<Button
								variant="outline"
								label={t('entry.start.joinInvite')}
								onPress={() => setMode('join')}
							/>
							<ErrorText>{signOutFailed ? t('entry.signOut.failed') : null}</ErrorText>
							<Button
								variant="plain"
								label={t('settings.signOut.account')}
								onPress={() => {
									setSignOutFailed(false);
									signOut().catch(() => setSignOutFailed(true));
								}}
							/>
						</>
					) : null}
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

function createErrorMessage(error: unknown): Message {
	if (!(error instanceof ApiError)) return { key: 'entry.errors.createFailed' };
	if (error.status === 0) return { key: 'entry.errors.createOffline' };
	if (error.status === 429) return { key: 'entry.errors.createRateLimited' };
	if (error.code === 'account_deletion_pending') return { key: 'entry.errors.deletionPending' };
	return { key: error.status >= 500 ? 'entry.errors.createRetry' : 'entry.errors.createFailed' };
}

function CreateFlat({ onBack }: { onBack: () => void }) {
	const t = useT();
	const { refresh } = useSession();
	const idempotent = useIdempotent();
	const [name, setName] = useState('');
	const [creatorName, setCreatorName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	async function submit() {
		const body = { name: name.trim(), creatorName: creatorName.trim() };
		if (!body.name) return setError(t('entry.errors.wgNameMissing'));
		if (!body.creatorName) return setError(t('entry.errors.displayNameMissing'));
		setBusy(true);
		setError(null);
		try {
			const { wg } = await idempotent('create', JSON.stringify(body), (idempotencyKey) =>
				api<{ wg: { shareCode: string } }>('/api/wg', { method: 'POST', body, idempotencyKey }),
			);
			await refresh(wg.shareCode);
		} catch (cause) {
			setError(t(createErrorMessage(cause)));
		} finally {
			setBusy(false);
		}
	}

	return (
		<View style={{ gap: 16 }}>
			<Typography variant="title" accessibilityRole="header">
				{t('entry.start.titleCreate')}
			</Typography>
			<Field
				label={t('entry.start.flatName')}
				placeholder={t('entry.start.flatNamePlaceholder')}
				value={name}
				onChangeText={setName}
				maxLength={WG_NAME_MAX_LENGTH}
			/>
			<Field
				label={t('entry.start.displayName')}
				placeholder={t('entry.start.displayNamePlaceholder')}
				value={creatorName}
				onChangeText={setCreatorName}
				maxLength={MEMBER_NAME_MAX_LENGTH}
			/>
			<ErrorText>{error}</ErrorText>
			<Button label={t('entry.start.create')} busy={busy} onPress={() => void submit()} />
			<Button variant="plain" label={t('shell.back')} onPress={onBack} />
		</View>
	);
}

function JoinFlat({ onBack }: { onBack: () => void }) {
	const t = useT();
	const { refresh } = useSession();
	const idempotent = useIdempotent();
	const [link, setLink] = useState('');
	const [name, setName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	async function submit() {
		const inviteToken = extractInviteToken(link);
		if (!inviteToken) return setError(t('entry.errors.notAnInviteLink'));
		if (!name.trim()) return setError(t('entry.errors.displayNameMissing'));
		setBusy(true);
		setError(null);
		try {
			const { wg } = await api<{ wg: { shareCode: string } }>(`/api/wg/invites/${inviteToken}`);
			const body = { name: name.trim(), inviteToken };
			await idempotent('join', JSON.stringify(body), (idempotencyKey) =>
				api(`/api/wg/${encodeURIComponent(wg.shareCode)}/members`, {
					method: 'POST',
					body,
					idempotencyKey,
				}),
			);
			await refresh(wg.shareCode);
		} catch (cause) {
			// Joined before, for example when the answer to the first tap got lost.
			if (errorCode(cause) === 'already_member' || errorCode(cause) === 'already_joined') {
				await refresh();
				onBack();
			} else {
				const status = cause instanceof ApiError ? cause.status : 500;
				setError(t(joinErrorMessage(status, errorCode(cause))));
			}
		} finally {
			setBusy(false);
		}
	}

	return (
		<View style={{ gap: 16 }}>
			<Typography variant="title" accessibilityRole="header">
				{t('entry.start.titleJoin')}
			</Typography>
			<Field
				label={t('entry.start.inviteLink')}
				value={link}
				onChangeText={setLink}
				autoCapitalize="none"
				autoCorrect={false}
				keyboardType="url"
			/>
			<Field
				label={t('entry.start.displayName')}
				placeholder={t('entry.start.displayNamePlaceholder')}
				value={name}
				onChangeText={setName}
				maxLength={MEMBER_NAME_MAX_LENGTH}
			/>
			<ErrorText>{error}</ErrorText>
			<Button label={t('entry.invite.join')} busy={busy} onPress={() => void submit()} />
			<Button variant="plain" label={t('shell.back')} onPress={onBack} />
		</View>
	);
}
