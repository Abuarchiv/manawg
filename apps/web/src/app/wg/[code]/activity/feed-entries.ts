import {
	type ActivityChange,
	type ActivityItem,
	groupActivityItemsByDay,
} from '@/composition/activity';
import type { RenderContext } from '@/core/audit-messages';
import { formatDecimal } from '@/core/utils/amount';
import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import { daysIntoWeek, type WeekStart } from '@/core/utils/week-start';
import type { Message, MessageKey } from '@/shared/i18n/message';
import type { Thing } from '@/shared/things';
import { type Area, areaOf, type Bundled, type Deed, deedOf, thingOf } from './feed-areas';

interface FeedPerson {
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

/** One thing somebody did to an entry; the same again counts up. */
interface FeedStep {
	change: ActivityChange;
	/** "Wieder geöffnet", "3 Stück entnommen". */
	text: string;
	/** The newest time it happened. */
	at: string;
	count: number;
}

/** One entry of the feed: a full sentence, and what it was about as a picture. */
export interface FeedEntry {
	item: ActivityItem;
	/** The way to the entry, as long as it exists. */
	href?: string | undefined;
	area?: Area | undefined;
	/** Reads after the name, "hat Brot gekauft."; without the name when the app did it. */
	text: string;
	/** What the sentence leaves out. */
	detail?: string;
	/** What one person did to this entry in a row, newest first. */
	steps?: FeedStep[];
	/** Bare name of what was done, bought or paid; the words of a post. */
	name?: string | undefined;
	deed?: Deed | undefined;
	thing?: Thing | undefined;
	/** The same deed several times in a row, newest first, with who did it. */
	bundle?: BundleItem[];
	/** When the oldest of several rows behind this entry happened. */
	since?: string;
	/** Who answered a post, and how often; on an answer it stands for all answers of that day. */
	answers?: { count: number; people: FeedPerson[] };
	/** The next entry is by the same person; a line leads there. */
	joined?: boolean;
}

export interface FeedDay {
	date: string;
	entries: FeedEntry[];
}

const isPost = (item: ActivityItem) => item.kind === 'announcement';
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
function countAnswers(items: readonly ActivityItem[]) {
	const byPost = new Map<string, { count: number; people: FeedPerson[] }>();
	for (const item of items) {
		const { href, change } = item;
		if (!href || (change !== 'answered' && change !== 'answerDeleted')) continue;
		const answers = byPost.get(href) ?? { count: 0, people: [] };
		answers.count += change === 'answered' ? 1 : -1;
		const person = personOf(item);
		if (change === 'answered' && !answers.people.some(({ id }) => id === person.id))
			answers.people.push(person);
		byPost.set(href, answers);
	}
	return byPost;
}

/** Ends in the id of one entry. Links to lists and settings do not say which one it was. */
const ENTRY_LINK = /(?:highlight=|absence=|#announcement-)./;

/**
 * Puts together what one person did to one entry in a row; `items` are the rows of one day. A row in
 * `apart` stands for several people and stays on its own.
 */
export function groupChanges(
	items: readonly ActivityItem[],
	apart?: ReadonlyMap<ActivityItem, unknown>,
): ActivityItem[][] {
	const runs: ActivityItem[][] = [];
	let before: string | undefined;
	for (const item of items) {
		const { memberId, href = '', change, kind, text, subject, detail, amountCents } = item;
		// Without an entry only the same words belong together, such as three invitations.
		const about = ENTRY_LINK.test(href)
			? change && href
			: kind === 'audit' && text && [text, subject, detail, amountCents].join();
		// A booked fixed cost carries the name of who pays, but the app did it.
		const key =
			memberId && about && change !== 'charged' && !apart?.has(item)
				? `${memberId} ${about}`
				: undefined;
		if (key && key === before) runs.at(-1)?.push(item);
		else runs.push([item]);
		before = key;
	}
	return runs;
}

/** The rows of the timeline that only carry a name, as sentences about somebody. */
const SENTENCES: Partial<Record<Deed, MessageKey>> = {
	bought: 'audit.shoppingBought.feed',
	added: 'audit.shoppingCreated.feed',
	done: 'audit.choreCompleted.feed',
	paid: 'activity.feed.paid',
	charged: 'activity.feed.fixedCostCharged',
	fixedCosts: 'activity.feed.fixedCost',
};

/**
 * Turns the visible part of the timeline into days of sentences. What one person did to one entry
 * in a row becomes one entry with steps, the same deed on several things one with pictures, and
 * the answers of a day go below their post; `loaded` knows them even while a filter hides them.
 * `search` keeps the entries that show these words.
 */
export function buildFeed(
	visible: ActivityItem[],
	loaded: readonly ActivityItem[],
	currentMemberId: string,
	{ locale, render, timeZone }: RenderContext,
	search = '',
): FeedDay[] {
	const answersOf = countAnswers(loaded);
	const gone = new Set(
		loaded.flatMap(({ change, href = '' }) =>
			change === 'deleted' && ENTRY_LINK.test(href) ? href : [],
		),
	);
	const query = search.trim().toLocaleLowerCase(locale);
	const selfOf = (item: ActivityItem) => (item.memberId === currentMemberId ? 'yes' : 'no');
	const money = (cents: number, currency?: string) =>
		formatMoney(cents, normalizeCurrency(currency), { locale });

	/** What was taken out in all these rows together, if each of them knows it. */
	function takenOut(rows: readonly ActivityItem[]) {
		const count = rows.reduce((sum, { used }) => sum + (used?.quantity ?? Number.NaN), 0);
		const unit = rows[0]?.used?.unit;
		return unit === undefined || Number.isNaN(count)
			? undefined
			: { count, unit, unitKey: unit, quantity: formatDecimal(count, locale) };
	}

	/** Every new price is a step of its own; anything else done again only counts. */
	function stepsOf(run: readonly ActivityItem[]): FeedStep[] {
		const steps: ActivityItem[][] = [];
		for (const item of run) {
			const last = steps.at(-1);
			if (last?.[0]?.change === item.change && item.change !== 'repriced') last?.push(item);
			else steps.push([item]);
		}
		return steps.flatMap((rows) => {
			const [item] = rows;
			// The other two happen to nobody's entry: the app books, and members join the flat.
			if (!item?.change || item.change === 'charged' || item.change === 'joined') return [];
			const { change, timestamp: at, amountCents = 0, previousAmountCents: before } = item;
			const values: Record<string, string> = {};
			const taken = takenOut(rows);
			if (change === 'repriced') {
				values.amount = money(amountCents, item.currency);
				values.from = before === undefined ? 'none' : money(before, item.currency);
			}
			if (change === 'used')
				values.amount = taken
					? `${taken.quantity} ${render({ key: 'inventory.unit', values: taken })}`
					: 'none';
			const text = render({ key: `activity.feed.step.${change}`, values });
			return { change, text, at, count: taken ? 1 : rows.length };
		});
	}

	function toText(run: readonly ActivityItem[], item: ActivityItem, area?: Area, deed?: Deed) {
		const { change = 'created', postAuthor, subject: name } = item;
		const self = selfOf(item);
		const say = (key: MessageKey, values: Message['values'] = {}) =>
			render({ key, values: { self, ...values } });
		if (isPost(item)) return say('activity.feed.posted');
		if (change === 'answered') {
			const whose = !postAuthor
				? 'none'
				: postAuthor.id === currentMemberId
					? 'yours'
					: postAuthor.id === item.memberId
						? 'own'
						: 'other';
			return say('activity.feed.answered', { whose, name: postAuthor?.name ?? '' });
		}
		const taken = run.length > 1 && takenOut(run);
		if (name && taken) return say('audit.inventoryConsumed.feed', { name, ...taken });
		const templateEdit = area === 'recurring' && (change === 'edited' || change === 'deleted');
		const sentence =
			item.kind === 'audit' ? templateEdit && 'activity.feed.fixedCost' : deed && SENTENCES[deed];
		if (name && sentence) return say(sentence, { change, name, title: name });
		return item.sentence && self === 'yes' ? (item.selfText ?? item.text) : item.text;
	}

	/** `run` is one row, or several that belong together; the newest one says what it looks like. */
	function toEntry(run: readonly ActivityItem[], newest: ActivityItem): FeedEntry {
		// A row knows only its own facts, so each comes from the newest one that has it.
		const subject = run.find((row) => row.subject)?.subject;
		const { amountCents, currency } = run.find((row) => row.amountCents !== undefined) ?? newest;
		const item: ActivityItem = {
			...newest,
			...(subject && { subject }),
			...(amountCents !== undefined && { amountCents }),
			...(currency && { currency }),
		};
		const area = areaOf(item);
		const deed = deedOf(item, area);
		const thing = thingOf(item, area, locale, subject);
		const href = item.change === 'deleted' || gone.has(item.href ?? '') ? undefined : item.href;
		const text = toText(run, item, area, deed);
		const post = run.find(isPost);
		const entry: FeedEntry = { item, href, area, text, name: subject, deed, thing };
		if (run.length > 1) {
			entry.steps = stepsOf(run);
			if (entry.steps.length === 0)
				entry.steps.push({ change: 'created', text, at: item.timestamp, count: run.length });
			entry.since = run.at(-1)?.timestamp ?? item.timestamp;
		} else if (subject && deed && deed !== 'done' && deed !== 'paid')
			entry.bundle = [
				{ id: item.id, name: subject, thing, href, by: personOf(item), amountCents, currency },
			];
		const answers = answersOf.get(post?.href ?? '');
		if (answers && answers.count > 0) entry.answers = answers;
		const detail = post ? '' : detailOf(run, item, area, text);
		if (detail) entry.detail = detail;
		return entry;
	}

	/** The words of the post it is about, or the facts its sentence does not name yet. */
	function detailOf(
		run: readonly ActivityItem[],
		{ subject = '', detail = '' }: ActivityItem,
		area: Area | undefined,
		text: string,
	): string {
		if (area === 'pinboard' && subject) return subject;
		// A post that is gone or older than the timeline has no words to show, only its kind.
		if (area === 'pinboard' && run.length > 1)
			return render({
				key: 'activity.feed.post',
				values: { kind: run.find((row) => row.detail)?.detail ?? 'none' },
			});
		const facts = detail
			.split(' · ')
			.filter((part) => !text.includes(part))
			.join(', ');
		return facts.charAt(0).toUpperCase() + facts.slice(1);
	}

	/** Whether the entry shows the words somebody looks for. */
	function matches(entry: FeedEntry): boolean {
		const { item, area, text, name, detail, deed, steps = [], answers } = entry;
		if (!query) return true;
		return [
			item.memberName,
			selfOf(item) === 'yes' && render({ key: 'activity.feed.you' }),
			text,
			name,
			detail,
			item.amountCents !== undefined && money(item.amountCents, item.currency),
			area && render({ key: `activity.feed.place.${area}` }),
			deed && render({ key: `activity.feed.label.${deed}` }),
			...steps.map((step) => step.text),
			...(answers?.people ?? []).map((person) => person.name),
		]
			.filter(Boolean)
			.join(' ')
			.toLocaleLowerCase(locale)
			.includes(query);
	}

	const days = groupActivityItemsByDay(visible, timeZone).flatMap(({ date, items }) => {
		// Answers go below the post of their day; several to an older post become one entry.
		const placed = new Set(items.filter(isPost).map((item) => item.href));
		const answersToday = countAnswers(items);
		const together = new Map<ActivityItem, FeedEntry['answers']>();
		const rows = items.filter((item) => {
			if (item.change !== 'answered') return true;
			if (placed.has(item.href)) return false;
			const answers = answersToday.get(item.href ?? '');
			if (item.subject && answers && answers.count > 1) {
				placed.add(item.href);
				together.set(item, answers);
			}
			return true;
		});
		const entries: FeedEntry[] = [];
		for (const run of groupChanges(rows, together)) {
			const [item] = run;
			const entry = item && toEntry(run, item);
			if (!entry) continue;
			const answers = together.get(item);
			if (answers) entry.answers = answers;
			if (!matches(entry)) continue;
			const last = entries.at(-1);
			if (last?.bundle && entry.bundle && last.deed === entry.deed) {
				last.bundle.push(...entry.bundle);
				last.since = item.timestamp;
				if (!isShared(last))
					last.text = render({
						key: `activity.feed.many.${last.deed as Exclude<Bundled, 'charged'>}`,
						values: { self: selfOf(item), count: last.bundle.length },
					});
				continue;
			}
			// The same photo twice in a row looks like a mistake; the second entry goes without.
			if (!entry.steps && entry.thing === last?.thing) delete entry.thing;
			entries.push(entry);
		}
		return entries.length > 0 ? { date, entries } : [];
	});
	for (const { entries } of days)
		entries.forEach((entry, index) => {
			const author = entry.steps ? undefined : authorOf(entry);
			entry.joined = Boolean(author) && author === authorOf(entries[index + 1]);
		});
	return days;
}

export interface FeedWeek {
	/** First and last calendar day it covers. */
	from: string;
	to: string;
	days: FeedDay[];
}

/** Days with entries that stay in sight. */
const RECENT_DAYS = 2;

const shiftDay = (date: string, days: number) => {
	const day = new Date(`${date}T12:00:00Z`);
	day.setUTCDate(day.getUTCDate() + days);
	return day.toISOString().slice(0, 10);
};

/** The newest days, and the ones before them week by week; the first of those weeks ends where the newest days begin. */
export function recentAndWeeks(
	days: readonly FeedDay[],
	weekStart?: WeekStart,
): { recent: FeedDay[]; weeks: FeedWeek[] } {
	const recent = days.slice(0, RECENT_DAYS);
	const before = recent.at(-1);
	const weeks: FeedWeek[] = [];
	for (const day of days.slice(RECENT_DAYS)) {
		const weekday = new Date(`${day.date}T12:00:00Z`).getUTCDay();
		const from = shiftDay(day.date, -daysIntoWeek(weekday, weekStart));
		const current = weeks.at(-1);
		if (current?.from === from) {
			current.days.push(day);
			continue;
		}
		const lastDay = shiftDay(from, 6);
		const to = before && lastDay >= before.date ? shiftDay(before.date, -1) : lastDay;
		weeks.push({ from, to, days: [day] });
	}
	return { recent, weeks };
}
