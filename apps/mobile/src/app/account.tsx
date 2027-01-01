import { useRouter } from 'expo-router';
import { useState } from 'react';
import { type LayoutChangeEvent, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountRows } from '~/components/account-rows';
import { Glyph } from '~/components/glyph';
import { PersonPanel } from '~/components/lead';
import { PushRow } from '~/components/push-row';
import { SectionHead } from '~/components/section-head';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import {
	Button,
	ErrorText,
	MemberAvatar,
	nameLines,
	Row,
	RowWords,
	Tappable,
	Typography,
} from '~/components/ui';
import { API_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { PUSH_IN_BUILD } from '~/lib/push';
import { useMembers } from '~/lib/queries';
import { useFlat, useSession } from '~/lib/session';
import { FACE, FONT, GUTTER, INK, useColors } from '~/lib/theme';
import { useInvite } from '~/lib/use-invite';

/** Narrower than 14 rem (times the text scale) the face leaves the panel to the words. */
const NARROW = 224;

export default function Account() {
	const t = useT();
	const flat = useFlat();
	const colors = useColors();
	const { openFlat, signOut } = useSession();
	const insets = useSafeAreaInsets();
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
			<ScrollView
				contentContainerStyle={{
					...SHEET_BODY,
					paddingBottom: Math.max(insets.bottom, SHEET_BODY.paddingBottom),
					gap: 32,
				}}
			>
				<OwnPanel />
				<Flatmates />
				<View>
					{PUSH_IN_BUILD ? <PushRow /> : null}
					<Row onPress={() => openFlat(null)}>
						<RowWords title={t('native.switchFlat')} />
						<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
					</Row>
					<Row onPress={() => openLink(`${API_URL}/wg/${encodeURIComponent(flat.code)}`)}>
						<RowWords title={t('native.openWeb')} detail={t('native.openWebHint')} />
						<Glyph name="chevronRight" size={20} color={colors.mutedForeground} />
					</Row>
					<AccountRows />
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

/** Your name, the flat and your role on your own colour, with your face. */
function OwnPanel() {
	const t = useT();
	const flat = useFlat();
	const members = useMembers().data;
	const me = members?.members.find((member) => member.id === flat.memberId);
	const router = useRouter();
	const { fontScale } = useWindowDimensions();
	const [width, setWidth] = useState(Number.POSITIVE_INFINITY);
	const wide = width >= NARROW * fontScale;
	const panel = (
		<PersonPanel name={me?.name ?? null} figure>
			<View
				onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
				style={{ minHeight: FACE.portrait, justifyContent: 'center' }}
			>
				{me && wide ? (
					<View style={{ position: 'absolute', top: 0, right: 0 }}>
						<MemberAvatar name={me.name} size={FACE.portrait} />
					</View>
				) : null}
				<View style={{ paddingRight: wide ? FACE.portrait + 16 : 0 }}>
					{me ? (
						<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
							<Typography variant="title" accessibilityRole="header" style={{ flexShrink: 1 }}>
								{me.name}
							</Typography>
							<Glyph name="pencil" size={20} color={INK} />
						</View>
					) : null}
					<Typography variant="strong" style={{ marginTop: 4 }}>
						{flat.name}
					</Typography>
					{me ? (
						<Typography
							variant="meta"
							color="mutedForeground"
							style={{ fontFamily: FONT.semibold }}
						>
							{t(me.isAdmin ? 'settings.people.admin' : 'settings.people.member')}
						</Typography>
					) : null}
				</View>
			</View>
		</PersonPanel>
	);
	if (!me) return panel;
	return (
		<Tappable
			accessibilityRole="button"
			onPress={() => router.navigate(`/member/${me.id}`)}
			scale={0.98}
		>
			{panel}
		</Tappable>
	);
}

/** The others in the flat as faces with their names, and the way to invite more. */
function Flatmates() {
	const t = useT();
	const flat = useFlat();
	const colors = useColors();
	const router = useRouter();
	const { fontScale } = useWindowDimensions();
	const { invite, inviting, error } = useInvite();
	const others = (useMembers().data?.members ?? []).filter(
		(member) => member.active && member.id !== flat.memberId,
	);
	return (
		<View style={{ gap: 12 }}>
			<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
				<View style={{ flex: 1 }}>
					<SectionHead>{t('settings.people.title')}</SectionHead>
				</View>
				<Button
					variant="secondary"
					label={t('settings.people.invite')}
					busy={inviting}
					leading={<Glyph name="invite" size={20} color={colors.foreground} />}
					onPress={() => void invite()}
				/>
			</View>
			{others.length === 0 ? (
				<Typography color="mutedForeground">{t('settings.people.alone')}</Typography>
			) : (
				<ScrollView
					horizontal
					showsHorizontalScrollIndicator={false}
					accessibilityLabel={t('settings.people.label')}
					style={{ marginHorizontal: -GUTTER }}
					contentContainerStyle={{ flexGrow: 1, paddingHorizontal: GUTTER, gap: 4 }}
				>
					{others.map((member) => (
						<Tappable
							key={member.id}
							accessibilityRole="button"
							onPress={() => router.navigate(`/member/${member.id}`)}
							style={{ flex: 1, minWidth: 68, alignItems: 'center', gap: 6, padding: 4 }}
						>
							<MemberAvatar name={member.name} size={FACE.strip} />
							<Typography
								variant="meta"
								numberOfLines={nameLines()}
								style={{ fontFamily: FONT.semibold, textAlign: 'center', maxWidth: 88 * fontScale }}
							>
								{member.name}
							</Typography>
							{member.isAdmin ? (
								<Typography
									variant="meta"
									color="mutedForeground"
									style={{ textAlign: 'center', marginTop: -6 }}
								>
									{t('settings.people.admin')}
								</Typography>
							) : null}
						</Tappable>
					))}
				</ScrollView>
			)}
			<ErrorText>{error ? t(error) : null}</ErrorText>
		</View>
	);
}
