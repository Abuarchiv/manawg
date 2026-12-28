import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { Button, ErrorText, Row, RowWords, Typography } from '~/components/ui';
import { type NativeKey, useT } from '~/lib/i18n';
import { readPush, readPushServer, turnPushOff, turnPushOn } from '~/lib/push';
import { flatKey } from '~/lib/queries';
import { useFlat, useSession } from '~/lib/session';
import { trackPushEnabled } from '~/lib/telemetry';
import { useColors } from '~/lib/theme';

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
	const missing: NativeKey | null = server.data === false ? 'native.pushNotOnServer' : null;

	async function toggle() {
		setHeading(!on);
		setError(null);
		setSwitchedOn(false);
		try {
			if (on) {
				await turnPushOff();
			} else {
				const result = await turnPushOn(flats);
				if (result === 'on') trackPushEnabled();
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
					<Typography accessibilityRole="alert" variant="meta">
						{t('native.pushBlocked')}
					</Typography>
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
		</View>
	);
}
