import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { relativeTimeMessage } from '@/core/utils/time';
import { boardThing } from '@/features/announcements/announcement-card-model';
import { isAnnouncementArchived } from '@/features/announcements/announcement-workflow';
import { splitAppointment } from '@/features/announcements/appointment';
import type { Announcement } from '@/features/announcements/components/announcement-types';
import { listFormat } from '@/shared/i18n/intl';
import { CheckCircle } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import { Moving } from '~/components/motion';
import { PersonThing } from '~/components/person-thing';
import { SectionHead } from '~/components/section-head';
import { Button, MemberAvatar, Row, RowWords, Tappable, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useBoard } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE, TOUCH, useColors } from '~/lib/theme';
import { ackOf, useBoardActions } from '~/lib/use-board-actions';
import { useNow } from '~/lib/use-today';

/** Posts in sight before "show more"; one that waits for somebody to take it on is never folded away. */
const POSTS_VISIBLE = 3;

/** Infos and decisions ask for nothing but a tick, and are gone with it. Everything else is a topic. */
export const isTopic = ({ kind }: Announcement) => kind !== 'info' && kind !== 'decision';

const waits = ({ kind, takers, authorMemberId }: Announcement, viewerId: string) =>
	(kind === 'problem' || kind === 'request') && takers.length === 0 && authorMemberId !== viewerId;

/** Who takes care of it, the viewer as "you" at the end; null while nobody does. */
export function useTakers(): (post: Announcement) => string | null {
	const t = useT();
	const { memberId } = useFlat();
	return ({ takers }) => {
		if (takers.length === 0) return null;
		const names = takers.filter((taker) => taker.memberId !== memberId).map(({ name }) => name);
		const withYou = names.length < takers.length;
		return t(withYou ? 'pinboard.card.takersWithYou' : 'pinboard.card.takers', {
			count: takers.length,
			names: listFormat(locale).format(withYou ? [...names, t('pinboard.card.you')] : names),
		});
	};
}

/**
 * The noticeboard on the start page: the way to write, and what is open. A post the member took on
 * stands above with what is theirs to do, so it is not told twice.
 */
export function Board({
	quiet,
}: {
	/** Nobody else is here to read it: only what somebody wrote. */
	quiet: boolean;
}) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const flat = useFlat();
	const now = useNow();
	const own = usePeople().find(flat.memberId)?.name ?? '';
	const board = useBoard();
	const { busy, tickOff } = useBoardActions();
	const [open, setOpen] = useState(false);
	const posts = (board.data?.announcements ?? []).filter(
		(post) => !isAnnouncementArchived(post, now) && !post.myReactions.includes('take'),
	);
	if (quiet && posts.length === 0) return null;
	const rest = posts.filter((post) => !waits(post, flat.memberId)).slice(POSTS_VISIBLE);
	// One row takes no more room than the button that would hide it.
	const surplus = rest.length > 1 ? rest : [];
	const shown = open ? posts : posts.filter((post) => !surplus.includes(post));
	return (
		<View style={{ gap: 12 }}>
			<SectionHead>{t('pinboard.page.title')}</SectionHead>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={t('pinboard.page.addPost')}
				onPress={() => router.navigate('/new-post')}
				scale={0.98}
				style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
			>
				<MemberAvatar name={own} size={FACE.row} />
				<View
					style={{
						flex: 1,
						minHeight: TOUCH,
						justifyContent: 'center',
						paddingHorizontal: 16,
						borderRadius: TOUCH / 2,
						backgroundColor: colors.secondary,
					}}
				>
					<Typography color="mutedForeground" numberOfLines={1}>
						{t('pinboard.page.prompt')}
					</Typography>
				</View>
			</Tappable>
			{shown.length > 0 ? (
				<View>
					<LayoutAnimationConfig skipEntering>
						{shown.map((post) => (
							<Moving key={post.id}>
								<PostRow
									post={post}
									now={now}
									busy={busy.includes(post.id)}
									onTick={() => void tickOff(post)}
								/>
							</Moving>
						))}
					</LayoutAnimationConfig>
				</View>
			) : null}
			{surplus.length > 0 ? (
				<Button
					variant="secondary"
					label={
						open
							? t('home.forYou.showLess')
							: t('pinboard.page.showMore', { count: `${surplus.length}` })
					}
					onPress={() => setOpen((value) => !value)}
				/>
			) : null}
		</View>
	);
}

/** One post: what it is about, who wrote it, what it waits for; the ring ticks an info off. */
function PostRow({
	post,
	now,
	busy,
	onTick,
}: {
	post: Announcement;
	now: number;
	busy: boolean;
	onTick: () => void;
}) {
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const flat = useFlat();
	const { find } = usePeople();
	const takersOf = useTakers();
	const isOwn = post.authorMemberId === flat.memberId;
	const author = find(post.authorMemberId)?.name ?? t('common.unknownPerson');
	// The lines of a post as one: "WLAN, Name: Birkenweg".
	const text = splitAppointment(post.content.trim())
		.text.replace(/([^\s.,:;!?])\s*\n\s*/g, '$1, ')
		.replace(/\s+/g, ' ');
	const thing = boardThing({ kind: post.kind, imageUrl: null }, text, locale);
	const takers = takersOf(post);
	const detail = [
		isOwn ? t('home.stories.you') : author,
		!takers && post.kind !== 'info' && t(`pinboard.kind.${post.kind}`),
		t(relativeTimeMessage(post.createdAt, now, locale)),
		takers,
		post.comments.length > 0 && t('pinboard.footer.replies', { count: post.comments.length }),
	]
		.filter(Boolean)
		.join(', ');
	return (
		<Row>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={[post.pinnedAt && t('pinboard.card.pinned'), text, detail]
					.filter(Boolean)
					.join(', ')}
				onPress={() => router.navigate(`/post/${post.id}`)}
				scale={0.98}
				style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }}
			>
				{thing ? (
					<PersonThing things={[thing]} name={author} />
				) : (
					<MemberAvatar name={author} size={FACE.row} />
				)}
				<RowWords title={text} detail={detail} />
				{post.pinnedAt ? <Glyph name="pin" size={18} color={colors.mutedForeground} /> : null}
			</Tappable>
			{isTopic(post) || isOwn || post.pinnedAt ? null : (
				<Tappable
					accessibilityRole="button"
					accessibilityLabel={t('pinboard.footer.reactionAria', {
						label: t(
							post.kind === 'info' ? 'pinboard.reaction.check' : `pinboard.reaction.${ackOf(post)}`,
						),
						subject: text,
						count: 0,
					})}
					accessibilityState={{ busy, disabled: busy }}
					disabled={busy}
					onPress={onTick}
					style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
				>
					<CheckCircle checked={busy} />
				</Tappable>
			)}
		</Row>
	);
}
