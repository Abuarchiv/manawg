import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Share, View } from 'react-native';
import { Glyph, type GlyphName } from '~/components/glyph';
import { useSnackbar } from '~/components/snackbar';
import { Card, DISC_INSET, Disc, Row, Tappable, Typography } from '~/components/ui';
import { api } from '~/lib/api';
import { API_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';

/** What a new flat can do first, in the place where its chores will be. */
export function FirstSteps({ alone }: { alone: boolean }) {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const [inviting, setInviting] = useState(false);

	async function invite() {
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
			await Share.share({ message: url });
		} catch {
			show({ text: t('native.inviteFailed') });
		} finally {
			setInviting(false);
		}
	}

	return (
		<Card>
			{alone ? (
				<Step
					first
					glyph="userPlus"
					title={t('native.inviteFlatmates')}
					hint={t('native.inviteHint')}
					disabled={inviting}
					onPress={() => void invite()}
				/>
			) : null}
			<Step
				first={!alone}
				glyph="basket"
				title={t('native.firstItem')}
				hint={t('native.firstItemHint')}
				onPress={() => router.navigate('/shopping')}
			/>
			<Step
				glyph="sparkle"
				title={t('native.planChores')}
				hint={t('native.planChoresHint')}
				onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/wg/${flat.code}/chores`)}
			/>
		</Card>
	);
}

function Step({
	glyph,
	title,
	hint,
	first = false,
	disabled = false,
	onPress,
}: {
	glyph: GlyphName;
	title: string;
	hint: string;
	first?: boolean;
	disabled?: boolean;
	onPress: () => void;
}) {
	const colors = useColors();
	const flat = useFlat();
	const { colorOf } = usePeople();
	return (
		<Tappable accessibilityRole="button" disabled={disabled} onPress={onPress}>
			<Row first={first} inset={DISC_INSET}>
				<Disc glyph={glyph} color={colorOf(flat.memberId)} />
				<View style={{ flex: 1 }}>
					<Typography variant="strong">{title}</Typography>
					<Typography variant="meta" color="mutedForeground">
						{hint}
					</Typography>
				</View>
				<Glyph name="caretRight" size={16} color={colors.mutedForeground} />
			</Row>
		</Tappable>
	);
}
