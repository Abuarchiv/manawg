import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Linking, Platform, Switch, View } from 'react-native';
import {
	CHAT_NOTIFY_LEVELS,
	type ChatNotifyLevel,
} from '@/core/notifications/notification-preferences';
import { Glyph } from '~/components/glyph';
import { Button, ErrorText, Row, RowWords, Spoken, Typography } from '~/components/ui';
import { api } from '~/lib/api';
import { type NativeKey, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { readPush, readPushServer, turnPushOff, turnPushOn } from '~/lib/push';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat, useSession } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';

/** The switch for notifications on this phone, in all flats of the account. */
export function PushRow() {
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const { state } = useSession();
	const flats = state.status === 'signedIn' ? state.flats : [];
	const phone = useQuery({ queryKey: ['push'], queryFn: readPush, staleTime: 0 });
	const server = useQuery({
		queryKey: flatKey(flat, 'notifications'),
		queryFn: () => readPushServer(flat, flats),
	});
	/** Where the switch is going while the server is asked. */
	const [heading, setHeading] = useState<boolean | null>(null);
	const [switchedOn, setSwitchedOn] = useState(false);
	const [error, setError] = useState<NativeKey | null>(null);

	const chosen = phone.data?.chosen === true;
	const on = chosen && phone.data?.allowed === true;
	const blocked = chosen && phone.data?.allowed === false;
	const missing: NativeKey | null = server.data?.sends === false ? 'native.pushNotOnServer' : null;

	async function toggle() {
		setHeading(!on);
		setError(null);
		setSwitchedOn(false);
		try {
			if (on) {
				await turnPushOff();
			} else {
				const result = await turnPushOn(flats);
				setSwitchedOn(result === 'on');
				if (result === 'noToken') setError('native.pushNoToken');
			}
		} catch {
			setError(on ? 'native.pushOffFailed' : 'native.pushOnFailed');
		} finally {
			await phone.refetch();
			setHeading(null);
		}
	}

	const checked = heading ?? on;
	const detail = t(missing ?? 'native.pushHint');
	return (
		<View>
			<Row
				label={`${t('native.push')}. ${detail}`}
				checked={checked}
				// What is on can be turned off, even if the server has stopped sending.
				disabled={heading !== null || !phone.data || (missing !== null && !on)}
				onPress={() => void toggle()}
			>
				<RowWords title={t('native.push')} detail={detail} />
				<View
					pointerEvents="none"
					accessibilityElementsHidden
					importantForAccessibility="no-hide-descendants"
				>
					<Switch
						value={checked}
						disabled={missing !== null && !on}
						trackColor={{ false: colors.input, true: colors.brand }}
						ios_backgroundColor={colors.input}
						thumbColor="#ffffff"
					/>
				</View>
			</Row>
			{blocked ? (
				<View style={{ gap: 8, paddingBottom: 12, alignItems: 'flex-start' }}>
					<Spoken variant="meta">{t('native.pushBlocked')}</Spoken>
					<Button
						variant="secondary"
						label={t('native.pushOpenSettings')}
						onPress={() => void Linking.openSettings()}
					/>
				</View>
			) : null}
			{switchedOn && on ? (
				<Typography variant="meta" color="mutedForeground">
					{t('native.pushTwice')}
				</Typography>
			) : null}
			<ErrorText>{error ? t(error) : null}</ErrorText>
			{on && server.data?.sends ? <ChatLevelRow level={server.data.chatLevel} /> : null}
		</View>
	);
}

/** How much of the chat of this flat arrives as a notification, also in the web app. */
function ChatLevelRow({ level }: { level: ChatNotifyLevel }) {
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const [heading, setHeading] = useState<ChatNotifyLevel | null>(null);
	const [failed, setFailed] = useState(false);

	async function choose(notifyChatLevel: ChatNotifyLevel) {
		setHeading(notifyChatLevel);
		setFailed(false);
		try {
			await idempotent('chat-level', sameBody({ notifyChatLevel }), (idempotencyKey, body) =>
				api(flatPath(flat, 'notifications'), {
					method: 'PATCH',
					memberId: flat.memberId,
					body,
					idempotencyKey,
				}),
			);
			await client.invalidateQueries({ queryKey: flatKey(flat, 'notifications') });
		} catch {
			setFailed(true);
		} finally {
			setHeading(null);
		}
	}

	const title = t('settings.notifications.prefs.chat');
	return (
		<>
			<Row
				disabled={heading !== null}
				onPress={() =>
					Alert.alert(
						title,
						undefined,
						[
							...CHAT_NOTIFY_LEVELS.map((value) => ({
								text: t(`settings.notifications.chatLevel.${value}`),
								onPress: () => void choose(value),
							})),
							// Android has room for three buttons and closes with a tap beside them.
							...(Platform.OS === 'ios'
								? [{ text: t('native.cancel'), style: 'cancel' as const }]
								: []),
						],
						{ cancelable: true },
					)
				}
			>
				<RowWords
					title={title}
					detail={t(`settings.notifications.chatLevel.${heading ?? level}`)}
				/>
				<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
			</Row>
			<ErrorText>{failed ? t('settings.notifications.errors.keyPreference') : null}</ErrorText>
		</>
	);
}
