import { getCalendars, getLocales } from 'expo-localization';
import { useState } from 'react';
import { View } from 'react-native';
import { extractInviteToken } from '@/core/utils/invite-token';
import { suggestCurrency } from '@/core/utils/suggest-currency';
import { isTimeZone } from '@/core/validators/time-zone';
import type { Message } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH, WG_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { AccountRows } from '~/components/account-rows';
import { CurrencyField } from '~/components/currency-field';
import { EntryLayout } from '~/components/entry-layout';
import { PlateButton } from '~/components/plate-button';
import { ThingTile } from '~/components/thing';
import { Button, ErrorText, Field, Row, RowWords } from '~/components/ui';
import { ApiError, api, errorCode } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { useSession } from '~/lib/session';
import { FACE } from '~/lib/theme';
import { useAccountName } from '~/lib/use-account-name';
import { useIdempotent } from '~/lib/use-idempotent';
import { useJoin } from '~/lib/use-join';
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
	const leftFlat = state.status === 'signedIn' ? state.leftFlat : undefined;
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
			{...(leftFlat ? { onBack: () => openFlat(leftFlat) } : {})}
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

function createErrorMessage(error: unknown): Message {
	if (!(error instanceof ApiError)) return { key: 'entry.errors.createFailed' };
	if (error.status === 0) return { key: 'entry.errors.createOffline' };
	if (error.status === 429) return { key: 'entry.errors.createRateLimited' };
	if (error.code === 'account_deletion_pending') return { key: 'entry.errors.deletionPending' };
	return { key: error.status >= 500 ? 'entry.errors.createRetry' : 'entry.errors.createFailed' };
}

/** Suggested by the same rules as on the web: where the device is, then the region it is set to. */
function deviceCurrency(): string {
	const regions = getLocales().map(({ regionCode, languageTag }) =>
		regionCode ? `und-${regionCode}` : languageTag,
	);
	return suggestCurrency(regions, getCalendars()[0]?.timeZone ?? '');
}

/** The zone the device is in; without one the server falls back to its own. */
function deviceTimeZone(): string | undefined {
	const zone = getCalendars()[0]?.timeZone;
	return isTimeZone(zone) ? zone : undefined;
}

function CreateFlat({ onBack }: { onBack: () => void }) {
	const t = useT();
	const { refresh } = useSession();
	const idempotent = useIdempotent();
	const { ref: nameField, previous: next } = useNextField();
	const [name, setName] = useState('');
	const accountName = useAccountName();
	const [entered, setCreatorName] = useState<string | null>(null);
	const creatorName = entered ?? accountName;
	const [currency, setCurrency] = useState(deviceCurrency);
	const [timeZone] = useState(deviceTimeZone);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	/** The new flat; while this page is still here, the list of flats did not load. */
	const [created, setCreated] = useState<string | null>(null);

	async function submit() {
		if (created) {
			setBusy(true);
			await refresh(created);
			return setBusy(false);
		}
		const body = { name: name.trim(), creatorName: creatorName.trim(), currency, timeZone };
		if (!body.name) return setError(t('entry.errors.wgNameMissing'));
		if (!body.creatorName) return setError(t('native.nameMissing'));
		setBusy(true);
		setError(null);
		try {
			const { wg } = await idempotent('create', sameBody(body), (idempotencyKey) =>
				api<{ wg: { shareCode: string } }>('/api/wg', { method: 'POST', body, idempotencyKey }),
			);
			setCreated(wg.shareCode);
			await refresh(wg.shareCode);
		} catch (cause) {
			setError(t(writeError(errorCode(cause), createErrorMessage(cause))));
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
			<CurrencyField value={currency} onChange={setCurrency} />
			<ErrorText>{created && !busy ? t('entry.public.loadFailed') : error}</ErrorText>
			<PlateButton
				label={t(created ? 'entry.invite.recheck' : 'entry.start.create')}
				busy={busy}
				onPress={() => void submit()}
			/>
		</EntryLayout>
	);
}

function JoinFlat({ onBack }: { onBack: () => void }) {
	const t = useT();
	// While this page is still here after joining, the list of flats did not load.
	const { join, openFlat, joined, busy, error, setError } = useJoin();
	const { ref: nameField, previous: next } = useNextField();
	const [link, setLink] = useState('');
	const accountName = useAccountName();
	const [entered, setName] = useState<string | null>(null);
	const name = entered ?? accountName;

	function submit() {
		if (joined) return void openFlat(joined);
		const token = extractInviteToken(link);
		if (!token) return setError({ key: 'entry.errors.notAnInviteLink' });
		void join(token, name);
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
				onSubmitEditing={submit}
			/>
			<ErrorText>
				{joined && !busy ? t('entry.public.loadFailed') : error ? t(error) : null}
			</ErrorText>
			<PlateButton
				label={t(joined ? 'entry.invite.recheck' : 'entry.invite.join')}
				busy={busy}
				onPress={submit}
			/>
		</EntryLayout>
	);
}
