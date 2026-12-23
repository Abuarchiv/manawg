import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Glyph, type GlyphName } from '~/components/glyph';
import { Sheet } from '~/components/sheet';
import {
	Avatar,
	Button,
	Card,
	DISC,
	DISC_INSET,
	ErrorText,
	Row,
	RowPressable,
	Typography,
} from '~/components/ui';
import { API_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat, useSession } from '~/lib/session';
import { FONT, GUTTER, useColors } from '~/lib/theme';
import { useInvite } from '~/lib/use-invite';

export default function Account() {
	const t = useT();
	const flat = useFlat();
	const { openFlat, signOut } = useSession();
	const { invite, error: inviteError } = useInvite();
	const active = usePeople().people.filter((person) => person.active);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);

	async function leaveSession() {
		setBusy(true);
		setFailed(false);
		try {
			await signOut();
		} catch {
			setFailed(true);
			setBusy(false);
		}
	}

	return (
		<Sheet title={t('native.flatAndAccount')} close={t('native.done')}>
			<ScrollView contentContainerStyle={{ padding: GUTTER, paddingBottom: 40, gap: 28 }}>
				<View style={{ gap: 20 }}>
					<Typography variant="title" accessibilityRole="header">
						{flat.name}
					</Typography>
					<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginLeft: -8 }}>
						{active.map((person) => (
							<View key={person.id} accessible style={{ width: 72, alignItems: 'center', gap: 8 }}>
								<Avatar name={person.name} color={person.color} size={52} />
								<Typography
									variant="meta"
									numberOfLines={1}
									style={person.id === flat.memberId ? { fontFamily: FONT.bold } : null}
								>
									{person.id === flat.memberId ? t('home.agenda.you') : person.name}
								</Typography>
							</View>
						))}
					</View>
				</View>
				<View style={{ gap: 12 }}>
					<Card>
						<LinkRow
							first
							glyph="userPlus"
							label={t('native.inviteFlatmates')}
							hint={t('native.inviteHint')}
							onPress={() => void invite()}
						/>
						<LinkRow
							glyph="houseLine"
							label={t('native.switchFlat')}
							onPress={() => openFlat(null)}
						/>
						<LinkRow
							glyph="gearSix"
							opensBrowser
							label={t('native.openWeb')}
							hint={t('native.openWebHint')}
							onPress={() =>
								void WebBrowser.openBrowserAsync(`${API_URL}/wg/${flat.code}/settings`)
							}
						/>
					</Card>
					<ErrorText>{inviteError ? t(inviteError) : null}</ErrorText>
				</View>
				<View style={{ gap: 12 }}>
					<ErrorText>{failed ? t('native.signOutFailed') : null}</ErrorText>
					<Button
						variant="secondary"
						label={t('native.signOut')}
						busy={busy}
						onPress={() => void leaveSession()}
					/>
				</View>
			</ScrollView>
		</Sheet>
	);
}

function LinkRow({
	glyph,
	label,
	hint,
	first = false,
	opensBrowser = false,
	onPress,
}: {
	glyph: GlyphName;
	label: string;
	hint?: string;
	first?: boolean;
	opensBrowser?: boolean;
	onPress: () => void;
}) {
	const colors = useColors();
	return (
		<RowPressable accessibilityRole="button" onPress={onPress}>
			<Row first={first} inset={DISC_INSET}>
				<View style={{ width: DISC, alignItems: 'center' }}>
					<Glyph name={glyph} size={24} color={colors.foreground} />
				</View>
				<View style={{ flex: 1 }}>
					<Typography variant="strong">{label}</Typography>
					{hint ? (
						<Typography variant="meta" color="mutedForeground">
							{hint}
						</Typography>
					) : null}
				</View>
				<Glyph
					name={opensBrowser ? 'arrowSquareOut' : 'caretRight'}
					size={opensBrowser ? 20 : 16}
					color={colors.mutedForeground}
				/>
			</Row>
		</RowPressable>
	);
}
