import { useState } from 'react';
import { joinErrorMessage } from '@/core/infra/join-flow';
import { extractInviteToken } from '@/core/utils/invite-token';
import type { Message } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH, WG_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { EntryLayout } from '~/components/entry-layout';
import { Glyph } from '~/components/glyph';
import { Button, ErrorText, Field, Tappable, Typography } from '~/components/ui';
import { ApiError, api, errorCode } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { useSession } from '~/lib/session';
import { RADIUS, useColors } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';
import { useNextField } from '~/lib/use-next-field';

type Mode = 'choose' | 'create' | 'join';

export default function Flats() {
	const t = useT();
	const colors = useColors();
	const { state, openFlat, signOut } = useSession();
	const [mode, setMode] = useState<Mode>('choose');
	const [signOutFailed, setSignOutFailed] = useState(false);
	const flats = state.status === 'signedIn' ? state.flats : [];
	const lostFlat = state.status === 'signedIn' ? state.lostFlat : undefined;
	const hint = lostFlat
		? t('native.lostFlat', { name: lostFlat })
		: flats.length === 0
			? t('native.noFlatHint')
			: null;

	if (mode === 'create') return <CreateFlat onBack={() => setMode('choose')} />;
	if (mode === 'join') return <JoinFlat onBack={() => setMode('choose')} />;
	return (
		<EntryLayout
			title={t(flats.length > 0 ? 'native.yourFlats' : 'native.noFlat')}
			{...(hint ? { hint } : {})}
		>
			{flats.map((flat) => (
				<Tappable
					key={flat.id}
					accessibilityRole="button"
					onPress={() => openFlat(flat)}
					style={{
						flexDirection: 'row',
						alignItems: 'center',
						gap: 12,
						minHeight: 64,
						paddingHorizontal: 18,
						borderRadius: RADIUS.control,
						borderCurve: 'continuous',
						borderWidth: 1,
						borderColor: colors.ring,
					}}
				>
					<Glyph name="houseLine" size={24} color={colors.foreground} />
					<Typography variant="strong" style={{ flex: 1 }}>
						{flat.name}
					</Typography>
					<Glyph name="caretRight" size={16} color={colors.mutedForeground} />
				</Tappable>
			))}
			<Button
				variant={flats.length > 0 ? 'secondary' : 'primary'}
				label={t('entry.start.createNew')}
				onPress={() => setMode('create')}
			/>
			<Button
				variant="secondary"
				label={t('entry.start.joinInvite')}
				onPress={() => setMode('join')}
			/>
			<ErrorText>{signOutFailed ? t('native.signOutFailed') : null}</ErrorText>
			<Button
				variant="plain"
				label={t('native.signOut')}
				onPress={() => {
					setSignOutFailed(false);
					signOut().catch(() => setSignOutFailed(true));
				}}
			/>
		</EntryLayout>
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
	const { ref: nameField, previous: next } = useNextField();
	const [name, setName] = useState('');
	const [creatorName, setCreatorName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	async function submit() {
		const body = { name: name.trim(), creatorName: creatorName.trim() };
		if (!body.name) return setError(t('entry.errors.wgNameMissing'));
		if (!body.creatorName) return setError(t('native.nameMissing'));
		setBusy(true);
		setError(null);
		try {
			const { wg } = await idempotent('create', sameBody(body), (idempotencyKey) =>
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
		<EntryLayout title={t('entry.start.titleCreate')} onBack={onBack}>
			<Field
				label={t('entry.start.flatName')}
				placeholder={t('entry.start.flatNamePlaceholder')}
				value={name}
				onChangeText={setName}
				maxLength={WG_NAME_MAX_LENGTH}
				{...next}
			/>
			<Field
				ref={nameField}
				label={t('native.nameInFlat')}
				placeholder={t('entry.start.displayNamePlaceholder')}
				value={creatorName}
				onChangeText={setCreatorName}
				maxLength={MEMBER_NAME_MAX_LENGTH}
				returnKeyType="go"
				onSubmitEditing={() => void submit()}
			/>
			<ErrorText>{error}</ErrorText>
			<Button label={t('entry.start.create')} busy={busy} onPress={() => void submit()} />
		</EntryLayout>
	);
}

function JoinFlat({ onBack }: { onBack: () => void }) {
	const t = useT();
	const { refresh } = useSession();
	const idempotent = useIdempotent();
	const { ref: nameField, previous: next } = useNextField();
	const [link, setLink] = useState('');
	const [name, setName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	async function submit() {
		const inviteToken = extractInviteToken(link);
		if (!inviteToken) return setError(t('entry.errors.notAnInviteLink'));
		if (!name.trim()) return setError(t('native.nameMissing'));
		setBusy(true);
		setError(null);
		try {
			const { wg } = await api<{ wg: { shareCode: string } }>(`/api/wg/invites/${inviteToken}`);
			const body = { name: name.trim(), inviteToken };
			await idempotent('join', sameBody(body), (idempotencyKey) =>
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
		<EntryLayout title={t('entry.start.titleJoin')} onBack={onBack}>
			<Field
				label={t('entry.start.inviteLink')}
				placeholder={t('native.linkPlaceholder')}
				value={link}
				onChangeText={setLink}
				autoCapitalize="none"
				autoCorrect={false}
				keyboardType="url"
				{...next}
			/>
			<Field
				ref={nameField}
				label={t('native.nameInFlat')}
				placeholder={t('entry.start.displayNamePlaceholder')}
				value={name}
				onChangeText={setName}
				maxLength={MEMBER_NAME_MAX_LENGTH}
				returnKeyType="go"
				onSubmitEditing={() => void submit()}
			/>
			<ErrorText>{error}</ErrorText>
			<Button label={t('entry.invite.join')} busy={busy} onPress={() => void submit()} />
		</EntryLayout>
	);
}
