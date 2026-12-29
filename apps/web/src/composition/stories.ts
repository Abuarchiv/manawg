import { dayKeyOf } from '@/core/utils/flat-day';
import type { FeedActivityItem, PostAnswer } from './activity-types';

const STORY_DAYS = 7;
const MAX_STORIES = 8;

export interface Story {
	memberId: string;
	memberName: string;
	kind: 'chore' | 'expense' | 'shopping' | 'announcement';
	timestamp: string;
	/** Its calendar day in the flat (YYYY-MM-DD). */
	day: string;
	/** Chore title, expense text, post text or, for a shopping trip, everything bought that day. */
	subjects: string[];
	amountCents?: number;
	currency?: string;
	href?: string;
	/** Answers below a post. */
	comments?: number;
	answer?: PostAnswer;
	postKind?: string;
}

export interface MemberStories {
	memberId: string;
	name: string;
	/** Oldest first, the order they are watched in. */
	stories: Story[];
}

/**
 * What people did, newest first: chores done, expenses paid, posts, and the things one person
 * bought on one day as a single trip. Edits and settings are not worth telling.
 */
export function tellActivity(activity: readonly FeedActivityItem[], zone: string): Story[] {
	const told: Story[] = [];
	const trips = new Map<string, Story>();
	const newestFirst = [...activity].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
	for (const item of newestFirst) {
		const { kind, subject, memberId } = item;
		if (!subject || !memberId) continue;
		if (kind !== 'chore' && kind !== 'expense' && kind !== 'shopping' && kind !== 'announcement')
			continue;
		const day = dayKeyOf(new Date(item.timestamp), zone);
		const tripKey = `${memberId}:${day}`;
		const trip = kind === 'shopping' ? trips.get(tripKey) : undefined;
		if (trip) {
			trip.subjects.push(subject);
			continue;
		}
		const story: Story = {
			memberId,
			memberName: item.memberName,
			kind,
			timestamp: item.timestamp,
			day,
			subjects: [subject],
			...(item.amountCents === undefined ? {} : { amountCents: item.amountCents }),
			...(item.currency === undefined ? {} : { currency: item.currency }),
			...(item.href === undefined ? {} : { href: item.href }),
			...(item.comments === undefined ? {} : { comments: item.comments }),
			...(item.answer === undefined ? {} : { answer: item.answer }),
			...(item.postKind === undefined ? {} : { postKind: item.postKind }),
		};
		if (kind === 'shopping') trips.set(tripKey, story);
		told.push(story);
	}
	return told;
}

/** The last days of every member who did something, the reader last. */
export function buildStories(
	activity: readonly FeedActivityItem[],
	members: ReadonlyArray<{ id: string; name: string; active: boolean }>,
	currentMemberId: string,
	zone: string,
	now: number,
): MemberStories[] {
	const oldest = now - STORY_DAYS * 86_400_000;
	const told = tellActivity(
		activity.filter((item) => Date.parse(item.timestamp) >= oldest),
		zone,
	);
	const newest = (entry: MemberStories) => entry.stories.at(-1)?.timestamp ?? '';
	return members
		.filter((member) => member.active)
		.map((member) => ({
			memberId: member.id,
			name: member.name,
			stories: told
				.filter((story) => story.memberId === member.id)
				.slice(0, MAX_STORIES)
				.reverse(),
		}))
		.filter((entry) => entry.stories.length > 0)
		.sort(
			(a, b) =>
				Number(a.memberId === currentMemberId) - Number(b.memberId === currentMemberId) ||
				newest(b).localeCompare(newest(a)),
		);
}
