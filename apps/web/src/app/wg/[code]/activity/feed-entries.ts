import { type ActivityItem, groupActivityItemsByDay } from '@/composition/activity';
import { MS_PER_DAY } from '@/core/utils/time';
import { expenseThing, type Thing } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';
import { type Bundled, type Deed, type Render, titleReader } from './feed-titles';

export interface FeedPerson {
	id: string;
	name: string;
}

export interface BundleItem {
	id: string;
	name: string;
	thing: Thing | undefined;
	href?: string | undefined;
	by: FeedPerson;
	amountCents?: number | undefined;
	currency?: string | undefined;
}

/** One entry of the feed: a full sentence, and what it was about as a picture. */
export interface FeedEntry {
	item: ActivityItem;
	/** Reads after the name, "hat Brot gekauft."; without the name when the app did it. */
	text: string;
	/** What the sentence leaves out. */
	detail?: string;
	/** Bare name of what was done, bought or paid. */
	name?: string;
	deed?: Deed;
	thing?: Thing | undefined;
	/** The same deed several times in a row, newest first, with who did it. */
	bundle?: BundleItem[];
	/** Who answered a post, and how often. */
	answers?: { count: number; people: FeedPerson[] };
	/** The newest entry with something to show; it opens the page as a poster. */
	lead?: boolean;
	/** The one large picture of its day; the number tells neighbours apart. */
	picture?: number;
	/** How often in a row the same thing happened. */
	times?: number;
	/** The next entry is by the same person; a line leads there. */
	joined?: boolean;
}

export interface FeedDay {
	date: string;
	entries: FeedEntry[];
}

const LARGE_FROM_CENTS = 2500;

const personOf = (item: ActivityItem): FeedPerson => ({
	id: item.memberId ?? '',
	name: item.memberName,
});

/** Several people, or the app, did it together: it has a heading instead of an author. */
export function isShared({ deed, bundle = [] }: FeedEntry): boolean {
	return (
		bundle.length > 1 && (deed === 'charged' || new Set(bundle.map(({ by }) => by.id)).size > 1)
	);
}

const authorOf = (entry: FeedEntry | undefined) =>
	entry && !isShared(entry) ? entry.item.memberId : undefined;

/** An answer arrives as a change of its own that links to the post it belongs to. */
function readAnswers(items: readonly ActivityItem[], render: Render) {
	const added = render({ key: 'audit.announcementCommentCreated.feed', values: { self: 'no' } });
	const removed = ['no', 'yes'].map((moderated) =>
		render({
			key: 'audit.announcementCommentDeleted.feed',
			values: { self: 'no', moderated },
		}),
	);
	const isAnswer = (item: ActivityItem) => item.kind === 'audit' && item.text === added;
	const byPost = new Map<string, { count: number; people: FeedPerson[] }>();
	for (const item of items) {
		if (!item.href || item.kind !== 'audit') continue;
		const step = isAnswer(item) ? 1 : removed.includes(item.text) ? -1 : 0;
		if (step === 0) continue;
		const answers = byPost.get(item.href) ?? { count: 0, people: [] };
		answers.count += step;
		const person = personOf(item);
		if (step > 0 && !answers.people.some(({ id }) => id === person.id)) answers.people.push(person);
		byPost.set(item.href, answers);
	}
	return { isAnswer, byPost };
}

/**
 * The expenses worth a large picture: from 25 euros, the biggest within a week on either side, and
 * never the same photo twice.
 */
function largeExpenses(items: readonly ActivityItem[]): Set<string> {
	const expenses = items.filter((item) => item.kind === 'expense');
	const time = (item: ActivityItem) => Date.parse(item.timestamp);
	const large = new Set<string>();
	const photos = new Set<Thing | undefined>();
	for (const item of expenses) {
		const cents = item.amountCents ?? 0;
		const photo = expenseThing(item.text);
		const beaten = expenses.some(
			(other) =>
				other !== item &&
				other.currency === item.currency &&
				Math.abs(time(other) - time(item)) <= 7 * MS_PER_DAY &&
				((other.amountCents ?? 0) > cents ||
					(other.amountCents === cents && time(other) > time(item))),
		);
		if (cents < LARGE_FROM_CENTS || beaten || photos.has(photo)) continue;
		photos.add(photo);
		large.add(item.id);
	}
	return large;
}

/**
 * One loud entry a day, the rest stays calm around it: the newest one that has a picture, unless
 * the day above already shows one of the same kind.
 */
function placePictures(days: FeedDay[], large: Set<string>): void {
	const entries = days.flatMap((day) => day.entries);
	const lead = entries.find((entry) => entry.deed || entry.item.kind === 'announcement');
	if (lead) lead.lead = true;
	let before = lead?.item.kind;
	let count = 0;
	for (const day of days) {
		if (lead && day.entries.includes(lead)) continue;
		const picture = day.entries.find(
			({ item, deed, thing, bundle = [] }) =>
				item.kind !== before &&
				((item.kind === 'announcement' && thing) ||
					(deed === 'bought' && bundle.length > 1) ||
					large.has(item.id)),
		);
		if (picture) picture.picture = count++;
		before = picture?.item.kind;
	}
}

/** "28.12.-02.01. · Visit" as the days and the reason. */
function readAbsence(detail: string): { from: string; to: string; reason: string } {
	const [range = '', ...reason] = detail.split(' · ');
	const [from = '', to = from] = range
		.split('-')
		.map((day) => day.trim().replace(/\b0(?=\d)/g, ''));
	return { from, to, reason: reason.join(' · ') };
}

/**
 * Turns the visible part of the timeline into days of sentences. The same deed several times in a
 * row becomes one entry, and the answers of a post go below it; `loaded` knows them even while a
 * filter hides them.
 */
export function buildFeed(
	visible: ActivityItem[],
	loaded: readonly ActivityItem[],
	currentMemberId: string,
	render: Render,
): FeedDay[] {
	const readTitle = titleReader(render);
	const { isAnswer, byPost } = readAnswers(loaded, render);
	const isPost = (item: ActivityItem) => item.kind === 'announcement';
	const shownPosts = new Set(visible.filter(isPost).map((item) => item.href));

	function toEntry(item: ActivityItem): FeedEntry {
		const self = item.memberId === currentMemberId ? 'yes' : 'no';
		if (item.kind === 'expense')
			return {
				item,
				text: render({ key: 'activity.feed.paid', values: { self, title: item.text } }),
				name: item.text,
				deed: 'paid',
				thing: expenseThing(item.text),
			};
		if (isPost(item)) {
			const answers = item.href && byPost.get(item.href);
			return {
				item,
				text: render({ key: 'activity.feed.posted', values: { self } }),
				thing: postThing(item.text),
				...(answers && answers.count > 0 && { answers }),
			};
		}
		if (item.kind === 'absence' && item.detail) {
			const { from, to, reason } = readAbsence(item.detail);
			return {
				item,
				text: render({
					key: 'activity.feed.away',
					values: { self, from, to, length: from === to ? 'day' : 'range' },
				}),
				thing: 'suitcase',
				...(reason && { detail: reason }),
			};
		}
		if (isAnswer(item)) {
			const post = loaded.find((other) => isPost(other) && other.href === item.href);
			if (post)
				return {
					item,
					text: render({
						key: 'activity.feed.answered',
						values: {
							self,
							whose:
								post.memberId === currentMemberId
									? 'yours'
									: post.memberId === item.memberId
										? 'own'
										: 'other',
							name: post.memberName,
						},
					}),
					detail: post.text,
				};
		}
		const title = readTitle(item.text);
		if (!title) {
			const text = item.sentence && self === 'yes' ? (item.selfText ?? item.text) : item.text;
			// The server joins facts with a middle dot; here they read as a list. Nothing is said twice.
			const detail =
				item.detail && !text.includes(item.detail) && item.detail.replaceAll(' · ', ', ');
			return { item, text, ...(detail && { detail }) };
		}
		const { name, sentence, change = 'created', deed } = title;
		const thing = title.thing(name);
		return {
			item,
			text: render({ key: sentence, values: { self, change, name, title: name, amount: name } }),
			name,
			thing,
			...(deed && { deed }),
			...(deed &&
				deed !== 'done' && {
					bundle: [
						{
							id: item.id,
							name,
							thing,
							href: item.href,
							by: personOf(item),
							amountCents: item.amountCents,
							currency: item.currency,
						},
					],
				}),
		};
	}

	const days = groupActivityItemsByDay(
		visible.filter((item) => !(isAnswer(item) && shownPosts.has(item.href))),
	).map(({ date, items }) => {
		const entries: FeedEntry[] = [];
		for (const item of items) {
			const entry = toEntry(item);
			const last = entries.at(-1);
			if (last?.bundle && entry.bundle && last.deed === entry.deed) {
				last.bundle.push(...entry.bundle);
				if (!isShared(last))
					last.text = render({
						key: `activity.feed.many.${last.deed as Exclude<Bundled, 'charged'>}`,
						values: {
							self: item.memberId === currentMemberId ? 'yes' : 'no',
							count: last.bundle.length,
						},
					});
			} else if (
				item.sentence &&
				last?.item.sentence &&
				last.item.memberId === item.memberId &&
				last.text === entry.text &&
				last.detail === entry.detail
			)
				last.times = (last.times ?? 1) + 1;
			else {
				// The same photo twice in a row looks like a mistake; the second entry goes without.
				if (entry.thing === last?.thing) delete entry.thing;
				entries.push(entry);
			}
		}
		entries.forEach((entry, index) => {
			const author = authorOf(entry);
			entry.joined = Boolean(author) && author === authorOf(entries[index + 1]);
		});
		return { date, entries };
	});
	placePictures(days, largeExpenses(visible));
	return days;
}
