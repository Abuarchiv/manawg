import { berlinDayKey } from '@/core/utils/berlin-day';
import type { FeedActivityItem, PostAnswer } from './activity-types';

const STORY_DAYS = 7;
const MAX_STORIES = 8;
const LEAD_DAYS = 3;

export interface Story {
	memberId: string;
	memberName: string;
	kind: 'chore' | 'expense' | 'shopping' | 'announcement';
	timestamp: string;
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
export function tellActivity(activity: readonly FeedActivityItem[]): Story[] {
	const told: Story[] = [];
	const trips = new Map<string, Story>();
	const newestFirst = [...activity].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
	for (const item of newestFirst) {
		const { kind, subject, memberId } = item;
		if (!subject || !memberId) continue;
		if (kind !== 'chore' && kind !== 'expense' && kind !== 'shopping' && kind !== 'announcement')
			continue;
		const day = `${memberId}:${berlinDayKey(new Date(item.timestamp))}`;
		const trip = kind === 'shopping' ? trips.get(day) : undefined;
		if (trip) {
			trip.subjects.push(subject);
			continue;
		}
		const story: Story = {
			memberId,
			memberName: item.memberName,
			kind,
			timestamp: item.timestamp,
			subjects: [subject],
			...(item.amountCents === undefined ? {} : { amountCents: item.amountCents }),
			...(item.currency === undefined ? {} : { currency: item.currency }),
			...(item.href === undefined ? {} : { href: item.href }),
			...(item.comments === undefined ? {} : { comments: item.comments }),
			...(item.answer === undefined ? {} : { answer: item.answer }),
			...(item.postKind === undefined ? {} : { postKind: item.postKind }),
		};
		if (kind === 'shopping') trips.set(day, story);
		told.push(story);
	}
	return told;
}

/**
 * The entry that opens the start page: the newest post of someone else from the last days, then
 * anything someone else did, then the newest entry at all.
 */
export function pickLead(
	told: readonly Story[],
	currentMemberId: string,
	now: number,
): Story | undefined {
	const others = told.filter((story) => story.memberId !== currentMemberId);
	const recent = now - LEAD_DAYS * 86_400_000;
	return (
		others.find(
			(story) => story.kind === 'announcement' && Date.parse(story.timestamp) >= recent,
		) ??
		others[0] ??
		told[0]
	);
}

/** Neighbouring shopping trips of one day become one picture; everything else stays alone. */
export function groupTrips(told: readonly Story[]): Story[][] {
	const groups: Story[][] = [];
	const dayOf = (story: Story) => berlinDayKey(new Date(story.timestamp));
	for (const story of told) {
		const last = groups.at(-1);
		if (
			story.kind === 'shopping' &&
			last?.[0]?.kind === 'shopping' &&
			dayOf(last[0]) === dayOf(story)
		)
			last.push(story);
		else groups.push([story]);
	}
	return groups;
}

/** The last days of every member who did something, the reader first. */
export function buildStories(
	activity: readonly FeedActivityItem[],
	members: ReadonlyArray<{ id: string; name: string; active: boolean }>,
	currentMemberId: string,
	now: number,
): MemberStories[] {
	const oldest = now - STORY_DAYS * 86_400_000;
	const told = tellActivity(activity.filter((item) => Date.parse(item.timestamp) >= oldest));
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
				Number(b.memberId === currentMemberId) - Number(a.memberId === currentMemberId) ||
				newest(b).localeCompare(newest(a)),
		);
}
