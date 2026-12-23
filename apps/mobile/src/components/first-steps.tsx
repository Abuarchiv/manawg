import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Glyph, type GlyphName } from '~/components/glyph';
import { Card, DISC_INSET, Disc, Row, Tappable, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { useInvite } from '~/lib/use-invite';

/** What a new flat can do first, in the place where its chores will be. */
export function FirstSteps({ alone }: { alone: boolean }) {
	const t = useT();
	const router = useRouter();
	const { invite, inviting, error } = useInvite();

	return (
		<Card>
			{alone ? (
				<Step
					first
					glyph="userPlus"
					title={t('native.inviteFlatmates')}
					hint={t(error ?? 'native.inviteHint')}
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
				glyph="broom"
				title={t('native.planChores')}
				hint={t('native.planChoresHint')}
				onPress={() => router.push('/new-chore')}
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
