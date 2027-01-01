import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { isFreeDueChore, type TodayImportantItem } from '@/composition/dashboard-today';
import type { Story } from '@/composition/stories';
import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import { getChoreStatus } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import type { MessageKey } from '@/shared/i18n/message';
import { choreThing, eventThing, expenseThing, groceryThing, type Thing } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';
import { CheckCircle } from '~/components/check-circle';
import { Moving } from '~/components/motion';
import { FacePair } from '~/components/payment-row';
import { PersonThing } from '~/components/person-thing';
import { Fold } from '~/components/section-head';
import { TakeOverButton, useBesideTakeOver } from '~/components/take-over';
import { ThingTile } from '~/components/thing';
import { Button, nameLines, Row, RowWords, Tappable, Typography } from '~/components/ui';
import type { EventDate } from '~/lib/event-dates';
import { locale, useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { pushTarget } from '~/lib/push-target';
import { useFlat } from '~/lib/session';
import { FACE, TOUCH } from '~/lib/theme';
import { useNow, useToday } from '~/lib/use-today';

/** Rows shown before "show more"; what the member owes is never folded away. */
const ROWS_VISIBLE = 3;
/** What the flat did, as far back as the page reads. */
const FEED_ROWS = 10;
/** So few of them stay in sight. */
const FEW_ROWS = 3;

const isDebt = (item: TodayImportantItem) => (item.amountCents ?? 0) < 0;

function thingOf(item: TodayImportantItem, title: string): Thing | undefined {
	switch (item.kind) {
		case 'chore':
			return choreThing(title, locale);
		case 'shopping':
			return groceryThing(title, locale) ?? 'tote';
		case 'announcement':
			return postThing(title, locale) ?? 'mailbox';
		case 'recurring':
			return expenseThing(title, locale);
		case 'absence':
			return 'suitcase';
		case 'event':
			return eventThing(title, locale);
		default:
			return 'receipt';
	}
}

/**
 * One thing that is open for the member: a chore, what they owe, the shopping list, a post, an
 * absence, a bill or the next event. Only what has a place here leads anywhere; the member's own chores carry the
 * ring that completes them, one nobody is on the button that takes it over, and a long press on
 * somebody's post reports it.
 */
function TodayRow({
	item,
	name,
	date,
	chore,
	done,
	onComplete,
	onReport,
}: {
	item: TodayImportantItem;
	/** Whom an absence is about, for the face on its picture. */
	name: string | undefined;
	/** Which date of an event this is. */
	date: EventDate | undefined;
	/** The chore in this row. */
	chore: Chore | undefined;
	done: boolean;
	onComplete: (chore: Chore) => void;
	/** For a post of somebody else. */
	onReport: (() => void) | undefined;
}) {
	const t = useT();
	const router = useRouter();
	const besideTakeOver = useBesideTakeOver();
	const flat = useFlat();
	const today = useToday();
	const title = typeof item.title === 'string' ? item.title : t(item.title);
	const detail = typeof item.detail === 'string' ? item.detail : t(item.detail);
	// "You owe Lena" and the sum belong together; the sum goes below.
	const sum =
		item.amountCents === undefined
			? undefined
			: formatMoney(Math.abs(item.amountCents), normalizeCurrency(item.currency), { locale });
	const go =
		item.kind === 'chore'
			? () =>
					chore
						? router.navigate({ pathname: '/chore/[id]', params: { id: chore.id } })
						: router.navigate('/chores')
			: item.kind === 'shopping'
				? () => router.navigate('/shopping')
				: item.kind === 'debt'
					? () => router.navigate('/expenses')
					: item.kind === 'announcement' && item.entityId
						? () => router.navigate(`/post/${item.entityId}`)
						: item.kind === 'recurring' && item.entityId
							? () => router.navigate(`/recurring/${item.entityId}`)
							: item.kind === 'absence'
								? () => router.navigate('/absences')
								: date
									? () =>
											router.navigate({
												pathname: '/event/[id]',
												params: { id: date.eventId, start: date.startsAt },
											})
									: undefined;
	const thing = thingOf(item, title);
	const words = (
		<>
			{item.people ? (
				<FacePair from={item.people[0] ?? ''} {...(item.people[1] ? { to: item.people[1] } : {})} />
			) : thing ? (
				<PersonThing things={[thing]} name={name} />
			) : (
				<ThingTile thing={undefined} size={FACE.row} glyph="calendar" />
			)}
			<View style={{ flex: 1, minWidth: 0 }}>
				<Typography variant="strong" numberOfLines={nameLines()}>
					{sum && !item.sum ? `${title} ${detail}` : title}
				</Typography>
				<Typography
					variant="meta"
					color={item.tone === 'danger' && !sum ? 'destructiveText' : 'mutedForeground'}
					numberOfLines={nameLines()}
				>
					{item.sum ? t(item.sum) : (sum ?? detail)}
				</Typography>
			</View>
		</>
	);
	if (!chore) {
		return (
			<Row
				{...(go ? { onPress: go } : {})}
				{...(onReport
					? {
							longPress: { label: t('native.report'), onPress: onReport },
							hint: t('native.reportHint'),
						}
					: {})}
			>
				{words}
			</Row>
		);
	}
	const free = isFreeDueChore(item, flat.timeZone, today);
	return (
		<Row style={free && { flexWrap: 'wrap' }}>
			<Tappable
				accessibilityRole="button"
				onPress={go}
				scale={0.98}
				style={[
					{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
					free && besideTakeOver,
				]}
			>
				{words}
			</Tappable>
			{free ? (
				<TakeOverButton chore={chore} />
			) : (
				<Tappable
					accessibilityRole="button"
					accessibilityLabel={t(
						`chores.completeDialog.trigger.${getChoreStatus(chore.nextDueAt, flat.timeZone, today).action}`,
						{ title: chore.title },
					)}
					accessibilityState={{ busy: done, disabled: done }}
					disabled={done}
					onPress={() => onComplete(chore)}
					style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
				>
					<CheckCircle checked={done} />
				</Tappable>
			)}
		</Row>
	);
}

/** What is open for the member, below the stage; after three rows the rest folds away. */
export function TodayRows({
	items,
	chores,
	absentees,
	authors,
	dates,
	doneIds,
	onComplete,
	nameOf,
}: {
	items: TodayImportantItem[];
	chores: Chore[];
	/** Member of each absence by its id. */
	absentees: ReadonlyMap<string, string>;
	/** Who wrote each post, by its id. */
	authors: ReadonlyMap<string, string>;
	/** The dates the events among the items come from. */
	dates: readonly EventDate[];
	doneIds: ReadonlySet<string>;
	onComplete: (chore: Chore) => void;
	nameOf: (memberId: string | undefined) => string | undefined;
}) {
	const t = useT();
	const flat = useFlat();
	const [open, setOpen] = useState(false);
	const rest = items.filter((item) => !isDebt(item)).slice(ROWS_VISIBLE);
	// One row takes no more room than the button that would hide it.
	const surplus = rest.length > 1 ? rest : [];
	const shown = open ? items : items.filter((item) => !surplus.includes(item));
	return (
		<View>
			<LayoutAnimationConfig skipEntering>
				{shown.map((item) => {
					const chore =
						item.kind === 'chore' ? chores.find(({ id }) => id === item.entityId) : undefined;
					const post = item.kind === 'announcement' ? item.entityId : undefined;
					return (
						<Moving key={`${item.kind}:${item.entityId ?? item.href}`}>
							<TodayRow
								item={item}
								name={nameOf(item.entityId ? absentees.get(item.entityId) : undefined)}
								date={
									item.kind === 'event'
										? dates.find(
												({ eventId, occurrenceIndex }) =>
													item.entityId === `${eventId}:${occurrenceIndex}`,
											)
										: undefined
								}
								chore={chore}
								done={chore ? doneIds.has(chore.id) : false}
								onComplete={onComplete}
								onReport={
									post && authors.get(post) !== flat.memberId
										? () => openReport('announcement', post)
										: undefined
								}
							/>
						</Moving>
					);
				})}
			</LayoutAnimationConfig>
			{surplus.length > 0 ? (
				<Button
					variant="secondary"
					label={
						open ? t('home.forYou.showLess') : t('home.forYou.showMore', { count: surplus.length })
					}
					onPress={() => setOpen((value) => !value)}
					style={{ marginTop: 8 }}
				/>
			) : null}
		</View>
	);
}

const KIND_THING: Record<Story['kind'], (subject: string, ui: Locale) => Thing | undefined> = {
	chore: choreThing,
	expense: expenseThing,
	shopping: groceryThing,
	announcement: postThing,
};

/** The photos that tell a story; a shopping trip without a matching grocery is a tote. */
function storyThings({ kind, subjects }: Story): Thing[] {
	const things = new Set<Thing>();
	for (const subject of subjects) {
		const thing = KIND_THING[kind](subject, locale);
		if (thing) things.add(thing);
	}
	if (things.size === 0 && kind === 'shopping') things.add('tote');
	return [...things].slice(0, 2);
}

const FEED_PLACE = { chore: '/chores', expense: '/expenses', shopping: '/shopping' } as const;

/** What the flat did, behind one row; inside one row each: the thing, who did what and when, the sum of an expense. */
export function FeedRows({ stories }: { stories: Story[] }) {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const now = useNow();
	const deeds = stories
		.filter(
			(story): story is Story & { kind: keyof typeof FEED_PLACE } => story.kind !== 'announcement',
		)
		.slice(0, FEED_ROWS);
	if (deeds.length === 0) return null;
	return (
		<Fold title={t('shell.nav.activity')} folds={deeds.length > FEW_ROWS}>
			<View>
				{deeds.map((story) => {
					const own = story.memberId === flat.memberId;
					// A done round or a purchase has no sheet of its own.
					const entry = story.kind === 'expense' ? pushTarget(story.href ?? '')?.route : undefined;
					const who = own ? t('home.stories.you') : story.memberName;
					// Several things of a hidden person read the same.
					const subjects = listFormat(locale).format([...new Set(story.subjects)]);
					const did = t(`home.feed.did.${story.kind}` as MessageKey, { self: own ? 'yes' : 'no' });
					const detail = `${who} ${did}, ${t(relativeTimeMessage(story.timestamp, now, locale))}`;
					const amount =
						story.amountCents === undefined
							? null
							: formatMoney(story.amountCents, normalizeCurrency(story.currency), { locale });
					return (
						<Row
							key={`${story.memberId}:${story.timestamp}`}
							onPress={() => router.navigate(entry ?? FEED_PLACE[story.kind])}
							label={[subjects, detail, amount].filter(Boolean).join(', ')}
						>
							<PersonThing things={storyThings(story)} name={story.memberName} />
							<RowWords title={subjects} detail={detail} />
							{amount === null ? null : <Typography variant="amount">{amount}</Typography>}
						</Row>
					);
				})}
			</View>
		</Fold>
	);
}
