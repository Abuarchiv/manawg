import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Glyph, type GlyphName } from '~/components/glyph';
import { Section } from '~/components/screen';
import {
	Avatar,
	Button,
	Card,
	DISC,
	DISC_INSET,
	ErrorText,
	Row,
	Tappable,
	Typography,
} from '~/components/ui';
import { API_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat, useSession } from '~/lib/session';
import { GUTTER, useColors } from '~/lib/theme';

export default function Account() {
	const t = useT();
	const flat = useFlat();
	const { openFlat, signOut } = useSession();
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
		<ScrollView contentContainerStyle={{ padding: GUTTER, paddingBottom: 40, gap: 28 }}>
			<Section title={flat.name}>
				<Card>
					{active.map((person, index) => (
						<Row key={person.id} first={index === 0} inset={DISC_INSET}>
							<Avatar name={person.name} color={person.color} size={DISC} />
							<Typography variant="strong" style={{ flex: 1 }}>
								{person.name}
							</Typography>
							{person.id === flat.memberId ? (
								<Typography color="mutedForeground">{t('home.agenda.you')}</Typography>
							) : null}
						</Row>
					))}
				</Card>
			</Section>
			<Card>
				<LinkRow
					first
					glyph="houseLine"
					label={t('native.switchFlat')}
					onPress={() => openFlat(null)}
				/>
				<LinkRow
					glyph="arrowSquareOut"
					label={t('native.openWeb')}
					hint={t('native.openWebHint')}
					onPress={() => void WebBrowser.openBrowserAsync(`${API_URL}/wg/${flat.code}/settings`)}
				/>
			</Card>
			<View style={{ gap: 12 }}>
				<ErrorText>{failed ? t('settings.signOut.failed') : null}</ErrorText>
				<Button
					variant="secondary"
					label={t('native.signOut')}
					busy={busy}
					onPress={() => void leaveSession()}
				/>
			</View>
		</ScrollView>
	);
}

function LinkRow({
	glyph,
	label,
	hint,
	first = false,
	onPress,
}: {
	glyph: GlyphName;
	label: string;
	hint?: string;
	first?: boolean;
	onPress: () => void;
}) {
	const colors = useColors();
	return (
		<Tappable accessibilityRole="button" onPress={onPress}>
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
				<Glyph name="caretRight" size={16} color={colors.mutedForeground} />
			</Row>
		</Tappable>
	);
}
