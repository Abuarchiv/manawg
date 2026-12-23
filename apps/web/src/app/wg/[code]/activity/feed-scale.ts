import type { ActivityItem } from '@/composition/activity';
import { MS_PER_DAY } from '@/core/utils/time';
import { expenseThing, type Thing } from '@/shared/things';
import type { FeedDay, FeedEntry } from './feed-entries';

const LARGE_FROM_CENTS = 2500;
/** Calm rows between two large pictures, so that the page never becomes a stack of posters. */
const CALM_ROWS = 2;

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
 * Decides what is loud: the newest entry with something to show, then what somebody really worked
 * on, once a day and with calm rows in between. A day without either gets one picture, unless the
 * day above already shows one of the same kind.
 */
export function placePictures(days: readonly FeedDay[]): void {
	const entries = days.flatMap((day) => day.entries);
	// What is gone has nothing to open.
	const lead = entries.find(({ item, deed, steps, href }) =>
		steps ? href : deed || item.kind === 'announcement',
	);
	if (lead) lead.lead = true;
	const isLoud = (entry: FeedEntry) => Boolean(entry.lead || entry.large);
	let calm = 0;
	for (const day of days) {
		const shown = new Set<string | undefined>();
		for (const entry of day.entries) {
			const { steps, href } = entry;
			if (steps) {
				const varied = new Set(steps.map(({ change }) => change)).size > 1;
				entry.large =
					isLoud(entry) || Boolean(varied && href && !shown.has(href) && calm >= CALM_ROWS);
				shown.add(href);
			}
			calm = isLoud(entry) ? 0 : calm + 1;
		}
	}
	const large = largeExpenses(entries.map(({ item }) => item));
	let before = lead?.item.kind;
	let count = 0;
	for (const day of days) {
		if (day.entries.some(isLoud)) continue;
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
