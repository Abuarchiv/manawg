import { useState } from 'react';
import { View } from 'react-native';
import { joinErrorMessage } from '@/core/infra/join-flow';
import { extractInviteToken } from '@/core/utils/invite-token';
import type { Message } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH, WG_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { AccountRows } from '~/components/account-rows';
import { EntryLayout } from '~/components/entry-layout';
import { PlateButton } from '~/components/plate-button';
import { ThingTile } from '~/components/thing';
import { Button, ErrorText, Field, Row, RowWords } from '~/components/ui';
import { ApiError, api, errorCode } from '~/lib/api';
import { TEXT_BLOCKED_CODE } from '~/lib/api-errors';
import { type NativeKey, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { useSession } from '~/lib/session';
import { FACE } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';
import { useNextField } from '~/lib/use-next-field';

type Mode = 'choose' | 'create' | 'join';

/** Each flat's keys lie a little differently. */
const TURNS = [6, -12, 20];

export default function Flats() {
	const t = useT();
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
			plate="house"
			tall={flats.length === 0}
			{...(hint ? { hint } : {})}
		>
			{flats.length > 0 ? (
				<View>
					{flats.map((flat, index) => (
						<Row key={flat.id} onPress={() => openFlat(flat)}>
							<View style={{ transform: [{ rotate: `${TURNS[index % TURNS.length]}deg` }] }}>
								<ThingTile thing="keys" size={FACE.row} />
							</View>
							<RowWords title={flat.name} />
						</Row>
					))}
				</View>
			) : null}
			<View style={{ gap: 10 }}>
				{flats.length > 0 ? (
					<Button
						size="large"
						variant="secondary"
						label={t('entry.start.createNew')}
						onPress={() => setMode('create')}
					/>
				) : (
					<PlateButton label={t('entry.start.createNew')} onPress={() => setMode('create')} />
				)}
				<Button
					size="large"
					variant="secondary"
					label={t('entry.start.joinInvite')}
					onPress={() => setMode('join')}
				/>
			</View>
			<ErrorText>{signOutFailed ? t('native.signOutFailed') : null}</ErrorText>
			<Button
				variant="plain"
				label={t('native.signOut')}
				onPress={() => {
					setSignOutFailed(false);
					signOut().catch(() => setSignOutFailed(true));
				}}
			/>
			<AccountRows />
		</EntryLayout>
	);
}

function createErrorMessage(error: unknown): Message | NativeKey {
	if (errorCode(error) === TEXT_BLOCKED_CODE) return 'native.textBlocked';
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
		<EntryLayout title={t('entry.start.titleCreate')} plate="ship" onBack={onBack}>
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
			<PlateButton label={t('entry.start.create')} busy={busy} onPress={() => void submit()} />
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
				const code = errorCode(cause);
				setError(
					t(code === TEXT_BLOCKED_CODE ? 'native.textBlocked' : joinErrorMessage(status, code)),
				);
			}
		} finally {
			setBusy(false);
		}
	}

	return (
		<EntryLayout title={t('entry.start.titleJoin')} plate="sandal" onBack={onBack}>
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
			<PlateButton label={t('entry.invite.join')} busy={busy} onPress={() => void submit()} />
		</EntryLayout>
	);
}
