import { KEY_RENDER_CONTEXT, type RenderContext } from '@/core/audit-messages';
import { dayKeyOf, prevDayStart, startOfDay } from '@/core/utils/flat-day';
import { formatShortDateRange } from '@/core/utils/time';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { MessageKey } from '@/shared/i18n/message';
import {
	ACTIVITY_HIDDEN_AUDIT_EVENT_TYPES,
	auditActivitySentence,
	auditDetail,
	auditEntry,
	getAuditHref,
	recurringExpenseHref,
} from './activity-audit';
import type { ActivityChange, ActivityItem } from './activity-types';

export {
	getActivityReminders,
	REMINDER_ANNOUNCEMENT_KINDS,
} from './activity-reminders';
export type { ActivityChange, ActivityItem };
export { ACTIVITY_HIDDEN_AUDIT_EVENT_TYPES };

interface MemberInput {
	id: string;
	name: string;
}

interface ActivityTimelineInput {
	members: MemberInput[];
	expenses: Array<{
		id: string;
		paidByMemberId: string;
		description: string;
		amountCents: number;
		currency?: string;
		occurredAt: string;
	}>;
	shoppingItems: Array<{
		id: string;
		addedByMemberId: string;
		boughtByMemberId?: string | null;
		name: string;
		createdAt: string;
		boughtAt: string | null;
	}>;
	announcements: Array<{
		id: string;
		authorMemberId: string;
		content: string;
		createdAt: string;
		source: string;
	}>;
	choreCompletions: Array<{
		id: string;
		choreId: string;
		choreTitle: string;
		completedByMemberId: string;
		completedAt: string;
	}>;
	recurringExpenses?: Array<{
		id: string;
		description: string;
		amountCents: number;
		currency?: string;
		paidByMemberId: string;
		createdAt: string;
		lastCreatedAt: string | null;
	}>;
	absences?: Array<{
		id: string;
		memberId: string;
		startDate: string;
		endDate: string;
		reason: string | null;
		createdAt: string;
	}>;
	auditEvents?: Array<{
		id: string;
		memberId: string | null;
		eventType: string;
		entityType?: string;
		entityId?: string | null;
		summary: string;
		metadataJson?: string | null;
		createdAt: string;
	}>;
	limit?: number;
}

interface ActivityChronicleGroup {
	date: string;
	items: ActivityItem[];
}

function memberName(members: Map<string, MemberInput>, id: string): string {
	return members.get(id)?.name ?? '—';
}

/** Sentences are rendered in the reader's locale; without a translator the keys stay and audit rows keep their stored summary. */
export function buildActivityTimeline(
	input: ActivityTimelineInput,
	ctx?: RenderContext,
): ActivityItem[] {
	const { locale, render, timeZone } = ctx ?? KEY_RENDER_CONTEXT;
	const say = (key: MessageKey, values?: Record<string, string>) =>
		render(values ? { key, values } : { key });
	const members = new Map(input.members.map((member) => [member.id, member]));
	const items: ActivityItem[] = [];

	for (const item of input.expenses) {
		items.push({
			id: item.id,
			kind: 'expense',
			timestamp: item.occurredAt,
			memberId: item.paidByMemberId,
			memberName: memberName(members, item.paidByMemberId),
			text: item.description,
			subject: item.description,
			change: 'paid',
			amountCents: item.amountCents,
			currency: item.currency ?? DEFAULT_CURRENCY,
			href: `/expenses?highlight=${encodeURIComponent(item.id)}`,
		});
	}

	for (const item of input.shoppingItems) {
		// A purchase belongs to the buyer, not to whoever added the item.
		const actorId = item.boughtAt
			? (item.boughtByMemberId ?? item.addedByMemberId)
			: item.addedByMemberId;
		items.push({
			id: item.id,
			kind: 'shopping',
			timestamp: item.boughtAt ?? item.createdAt,
			memberId: actorId,
			memberName: memberName(members, actorId),
			text: say(item.boughtAt ? 'audit.timeline.shoppingBought' : 'audit.timeline.shoppingAdded', {
				name: item.name,
			}),
			subject: item.name,
			change: item.boughtAt ? 'bought' : 'added',
			href: `/shopping?highlight=${encodeURIComponent(item.id)}`,
		});
	}

	// An edit or an answer only carries the id of its post; words and author come from the post itself.
	const posts = new Map<string, Pick<ActivityItem, 'subject' | 'postAuthor'>>();
	for (const item of input.announcements) {
		const href = `/pinboard#announcement-${encodeURIComponent(item.id)}`;
		const name = memberName(members, item.authorMemberId);
		posts.set(href, { subject: item.content, postAuthor: { id: item.authorMemberId, name } });
		items.push({
			id: item.id,
			kind: 'announcement',
			timestamp: item.createdAt,
			memberId: item.authorMemberId,
			memberName: name,
			text: item.content,
			subject: item.content,
			change: 'posted',
			href,
		});
	}

	for (const item of input.choreCompletions) {
		items.push({
			id: item.id,
			kind: 'chore',
			timestamp: item.completedAt,
			memberId: item.completedByMemberId,
			memberName: memberName(members, item.completedByMemberId),
			text: say('audit.timeline.choreDone', { title: item.choreTitle }),
			subject: item.choreTitle,
			change: 'done',
			href: `/chores?highlight=${encodeURIComponent(item.choreId)}`,
		});
	}

	for (const item of input.recurringExpenses ?? []) {
		items.push({
			id: item.id,
			kind: 'recurring',
			timestamp: item.lastCreatedAt ?? item.createdAt,
			memberId: item.paidByMemberId,
			memberName: memberName(members, item.paidByMemberId),
			text: say(
				item.lastCreatedAt
					? 'audit.timeline.recurringFromTemplate'
					: 'audit.timeline.recurringCreated',
				{ description: item.description },
			),
			subject: item.description,
			change: item.lastCreatedAt ? 'charged' : 'created',
			amountCents: item.amountCents,
			currency: item.currency ?? DEFAULT_CURRENCY,
			href: recurringExpenseHref(item.id),
		});
	}

	for (const item of input.absences ?? []) {
		const away = (self: string) =>
			say('audit.timeline.absenceAway', {
				self,
				range: formatShortDateRange(item.startDate, item.endDate, timeZone, locale),
				length:
					dayKeyOf(new Date(item.startDate), timeZone) ===
					dayKeyOf(new Date(item.endDate), timeZone)
						? 'day'
						: 'range',
			});
		items.push({
			id: item.id,
			kind: 'absence',
			timestamp: item.createdAt,
			memberId: item.memberId,
			memberName: memberName(members, item.memberId),
			text: away('no'),
			selfText: away('yes'),
			sentence: true,
			...(item.reason ? { detail: item.reason } : {}),
			href: `/chores?panel=absences&absence=${encodeURIComponent(item.id)}`,
		});
	}

	for (const item of input.auditEvents ?? []) {
		const detail = auditDetail(item.metadataJson, ctx);
		const href = getAuditHref(item);
		const actorName = item.memberId
			? memberName(members, item.memberId)
			: say('audit.timeline.system');
		const { text, selfText } = auditActivitySentence(item, actorName, ctx);
		const post = href && posts.get(href);
		items.push({
			id: item.id,
			kind: 'audit',
			timestamp: item.createdAt,
			memberId: item.memberId,
			memberName: actorName,
			text,
			...(selfText ? { selfText } : {}),
			sentence: true,
			...(detail ? { detail } : {}),
			...auditEntry(item),
			...(post || {}),
			...(href ? { href } : {}),
		});
	}

	return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, input.limit ?? 50);
}

/** Groups items by calendar day of the flat, newest day first; the page labels the days in the reader's language. */
export function groupActivityItemsByDay(
	items: ActivityItem[],
	timeZone: string,
): ActivityChronicleGroup[] {
	const groups = new Map<string, ActivityItem[]>();
	for (const item of items) {
		const key = dayKeyOf(new Date(item.timestamp), timeZone);
		groups.set(key, [...(groups.get(key) ?? []), item]);
	}
	return Array.from(groups.entries())
		.sort(([a], [b]) => b.localeCompare(a))
		.map(([date, groupItems]) => ({ date, items: groupItems }));
}

/** Whether a day key of the flat is today or yesterday. */
export function activityDayRelation(
	date: string,
	timeZone: string,
	now = Date.now(),
): 'today' | 'yesterday' | null {
	if (date === dayKeyOf(new Date(now), timeZone)) return 'today';
	// Not `now - 24h`: on the day after spring-forward (23h) that lands two days back.
	const yesterday = prevDayStart(startOfDay(new Date(now), timeZone), timeZone);
	if (date === dayKeyOf(yesterday, timeZone)) return 'yesterday';
	return null;
}

/** Whether the loaded window is full (filters only see these entries) and whether a larger window can still be requested. */
export function activityWindowState(
	itemCount: number,
	limit: number,
	maxItems: number,
): { windowFull: boolean; canLoadMore: boolean } {
	const windowFull = itemCount >= limit;
	return { windowFull, canLoadMore: windowFull && limit < maxItems };
}
