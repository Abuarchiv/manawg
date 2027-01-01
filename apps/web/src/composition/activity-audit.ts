import {
	auditFeedMessage,
	isPassiveAuditEvent,
	KEY_RENDER_CONTEXT,
	parseAuditMetadata,
	type RenderContext,
} from '@/core/audit-messages';
import { formatShortDateRange } from '@/core/utils/time';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import { timeZoneLabel } from '@/core/validators/time-zone';
import { ANNOUNCEMENT_KINDS } from '@/features/announcements/announcement-workflow';
import type { Message, MessageKey } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import type { ActivityChange, ActivityItem } from './activity-types';

/** Chat audits carry no content worth a feed row and would crowd out real events. */
const CHAT_AUDIT_EVENT_TYPES = [
	'chat.message.created',
	'chat.message.edited',
	'chat.message.deleted',
] as const;

/**
 * Audit events the chronicle never shows: chat noise, plus events whose raw
 * row (expense, shopping item, completion, ...) is already a timeline entry.
 */
export const ACTIVITY_HIDDEN_AUDIT_EVENT_TYPES = [
	...CHAT_AUDIT_EVENT_TYPES,
	'expense.created',
	'recurring.charged',
	'recurring.created',
	'recurring.advanced',
	'shopping.created',
	'shopping.bought',
	'chore.completed',
	'announcement.created',
	'absence.created',
] as const;

const CHANGES: Readonly<Record<string, ActivityChange>> = {
	'announcement.updated': 'edited',
	'announcement.deleted': 'deleted',
	'announcement.comment.created': 'answered',
	'announcement.comment.updated': 'answerEdited',
	'announcement.comment.deleted': 'answerDeleted',
	'absence.updated': 'edited',
	'absence.deleted': 'deleted',
	'shopping.updated': 'edited',
	'shopping.reopened': 'relisted',
	'shopping.deleted': 'deleted',
	'chore.created': 'created',
	'chore.updated': 'edited',
	'chore.deleted': 'deleted',
	'chore.completion_undone': 'undone',
	'chore.skipped': 'skipped',
	'event.created': 'created',
	'event.updated': 'edited',
	'event.deleted': 'deleted',
	'inventory.created': 'created',
	'inventory.updated': 'edited',
	'inventory.consumed': 'used',
	'inventory.deleted': 'deleted',
	'expense.updated': 'edited',
	'expense.deleted': 'deleted',
	'expense.split.settled': 'settled',
	'expense.split.reopened': 'unsettled',
	'recurring.updated': 'edited',
	'recurring.paused': 'paused',
	'recurring.auto_paused': 'paused',
	'recurring.resumed': 'resumed',
	'recurring.deleted': 'deleted',
	'member.joined': 'joined',
};

/** The entry an event belongs to and what happened to it, as far as its metadata tells. */
export function auditEntry(event: {
	eventType: string;
	metadataJson?: string | null;
}): Pick<
	ActivityItem,
	'change' | 'subject' | 'amountCents' | 'previousAmountCents' | 'currency' | 'used'
> {
	const { eventType } = event;
	const metadata = parseAuditMetadata(event.metadataJson) ?? {};
	const { amountCents, previousAmountCents, currency, appliedDelta, unit } = metadata;
	const repriced =
		typeof amountCents === 'number' &&
		typeof previousAmountCents === 'number' &&
		previousAmountCents !== amountCents;
	let change = CHANGES[eventType];
	if (eventType === 'announcement.updated' && metadata.statusChanged === true)
		change = metadata.status === 'resolved' ? 'resolved' : 'reopened';
	else if (repriced) change = 'repriced';
	const subject =
		change &&
		[metadata.title, metadata.name, metadata.description].find(
			(name): name is string => typeof name === 'string' && name.length > 0,
		);
	return {
		...(change && { change }),
		...(subject && { subject }),
		...(typeof amountCents === 'number' && {
			amountCents,
			currency: typeof currency === 'string' ? currency : DEFAULT_CURRENCY,
		}),
		...(repriced && { previousAmountCents }),
		...(typeof appliedDelta === 'number' &&
			typeof unit === 'string' && { used: { quantity: Math.abs(appliedDelta), unit } }),
	};
}

/** Short facts of an event ("Problem · mit Bild"), rendered from its metadata in the reader's locale. */
export function auditDetail(
	metadataJson?: string | null,
	ctx: RenderContext = KEY_RENDER_CONTEXT,
): string | undefined {
	const metadata = parseAuditMetadata(metadataJson);
	if (!metadata) return undefined;
	const say = (key: MessageKey, values?: Message['values']) =>
		ctx.render(values ? { key, values } : { key });
	const { locale, timeZone } = ctx;
	try {
		const parts: string[] = [];
		if (typeof metadata.description === 'string' && metadata.description.length > 0) {
			parts.push(metadata.description);
		}
		if (typeof metadata.title === 'string' && metadata.title.length > 0) {
			parts.push(metadata.title);
		}
		if (typeof metadata.quantity === 'string' && metadata.quantity.length > 0) {
			parts.push(metadata.quantity);
		}
		// Only known pinboard kinds: chat audits carry kind 'text'/'image', which is not user text.
		const kind = ANNOUNCEMENT_KINDS.find((known) => known === metadata.kind);
		if (kind) {
			parts.push(say(`pinboard.kind.${kind}`));
		}
		if (metadata.hasImage === true) {
			parts.push(say('audit.detail.withImage'));
		}
		if (typeof metadata.reason === 'string' && metadata.reason.length > 0) {
			parts.push(metadata.reason);
		}
		if (typeof metadata.splitCount === 'number') {
			parts.push(say('audit.detail.splitCount', { count: metadata.splitCount }));
		}
		if (typeof metadata.nameBefore === 'string' && typeof metadata.nameAfter === 'string') {
			if (metadata.nameBefore !== metadata.nameAfter) {
				parts.push(
					say('audit.detail.renamed', { before: metadata.nameBefore, after: metadata.nameAfter }),
				);
			}
		}
		const { currencyBefore, currencyAfter } = metadata;
		if (typeof currencyBefore === 'string' && typeof currencyAfter === 'string') {
			parts.push(
				say('audit.detail.currencyChanged', { before: currencyBefore, after: currencyAfter }),
			);
		}
		const { timeZoneBefore, timeZoneAfter } = metadata;
		if (typeof timeZoneBefore === 'string' && typeof timeZoneAfter === 'string') {
			parts.push(
				say('audit.detail.timeZoneChanged', {
					before: timeZoneLabel(timeZoneBefore),
					after: timeZoneLabel(timeZoneAfter),
				}),
			);
		}
		if (typeof metadata.intervalDays === 'number') {
			parts.push(say('audit.detail.everyDays', { days: metadata.intervalDays }));
		}
		if (typeof metadata.intervalMonths === 'number') {
			parts.push(say('audit.detail.everyMonths', { months: metadata.intervalMonths }));
		}
		if (typeof metadata.startDate === 'string' && typeof metadata.endDate === 'string') {
			parts.push(formatShortDateRange(metadata.startDate, metadata.endDate, timeZone, locale));
		}
		if (typeof metadata.nextDueAt === 'string') {
			const { nextDueAt } = metadata;
			parts.push(
				say('audit.detail.nextDue', {
					date: formatShortDateRange(nextDueAt, nextDueAt, timeZone, locale),
				}),
			);
		}
		return parts.length > 0 ? parts.join(' · ') : undefined;
	} catch {
		return undefined;
	}
}

export function getAuditHref(event: {
	eventType: string;
	entityType?: string;
	entityId?: string | null;
	metadataJson?: string | null;
}): string | undefined {
	const metadata = parseAuditMetadata(event.metadataJson);
	const announcementId =
		typeof metadata?.announcementId === 'string' && metadata.announcementId.length > 0
			? metadata.announcementId
			: event.entityType === 'announcement' && event.entityId
				? event.entityId
				: null;

	if (announcementId) return announcementHref(announcementId);
	if (event.entityType === 'shopping_item' && event.entityId) {
		return `/shopping?highlight=${encodeURIComponent(event.entityId)}`;
	}
	if (event.entityType === 'chore' && event.entityId) {
		return `/chores?highlight=${encodeURIComponent(event.entityId)}`;
	}
	if (event.entityType === 'member_absence' && event.entityId) {
		return `/chores?panel=absences&absence=${encodeURIComponent(event.entityId)}`;
	}
	if (event.entityType === 'recurring_expense' && event.entityId) {
		return recurringExpenseHref(event.entityId);
	}
	if (event.entityType === 'wg_event' && event.entityId) {
		return `/calendar?highlight=${encodeURIComponent(event.entityId)}`;
	}
	if (event.entityType === 'inventory_item' && event.entityId) {
		return `/supplies?highlight=${encodeURIComponent(event.entityId)}`;
	}
	if (event.entityType === 'expense_payment') return '/expenses?panel=payments';
	// A settled share belongs to its expense; reminders and imports have no page of their own.
	if (event.entityType?.startsWith('expense')) {
		const expenseId = event.entityType === 'expense' ? event.entityId : metadata?.expenseId;
		return typeof expenseId === 'string' && expenseId.length > 0
			? `/expenses?highlight=${encodeURIComponent(expenseId)}`
			: '/expenses';
	}
	if (event.entityType === 'member' && event.eventType.startsWith('notification.')) {
		return '/settings#notifications';
	}
	if (event.entityType === 'wg') return '/settings#access';
	return undefined;
}

/**
 * The feed puts the actor's current name in front, so the summary loses the name it was written
 * with ("Anna hat …" → "hat …"). After a rename that stored name differs; summaries are written as
 * "<Name> hat/ist …", so the part before the first " hat "/" ist " is the old name.
 */
export function formatAuditActivityText(summary: string, actorName: string): string {
	const trimmed = summary.trim();
	const prefix = `${actorName} `;
	if (trimmed.toLocaleLowerCase('de-DE').startsWith(prefix.toLocaleLowerCase('de-DE'))) {
		return trimmed.slice(prefix.length);
	}
	// Passive summaries ("<Beschreibung> wurde …") never start with a name; a description may
	// itself contain "hat"/"ist", so only an actor-style summary loses its first words.
	if (actorName === 'System' || / wurde /u.test(trimmed)) return trimmed;
	const verb = /^\S.*? (?=(?:hat|ist) )/u.exec(trimmed);
	return verb && verb[0].length <= MEMBER_NAME_MAX_LENGTH + 1
		? trimmed.slice(verb[0].length)
		: trimmed;
}

/**
 * The sentence of an audit row for the reader. Rows that carry their sentence parameters render
 * from the catalog in the reader's locale, with `selfText` for the reader's own rows. Older rows
 * (and calls without a translator) show the stored German summary.
 */
export function auditActivitySentence(
	event: { eventType: string; summary: string; metadataJson?: string | null },
	actorName: string,
	ctx?: RenderContext,
): { text: string; selfText?: string } {
	const metadata = parseAuditMetadata(event.metadataJson);
	const feed = ctx && auditFeedMessage(event.eventType, metadata, ctx.locale, false);
	if (ctx && feed) {
		const text = ctx.render(feed);
		const own = auditFeedMessage(event.eventType, metadata, ctx.locale, true);
		const selfText = own && !isPassiveAuditEvent(event.eventType) ? ctx.render(own) : text;
		return selfText === text ? { text } : { text, selfText };
	}
	const text = formatAuditActivityText(event.summary, actorName);
	// i18n-ignore German verb agreement for stored rows
	const selfText = text.replace(/^hat\b/u, 'hast').replace(/^ist\b/u, 'bist');
	return selfText === text ? { text } : { text, selfText };
}

function announcementHref(announcementId: string): string {
	return `/pinboard#announcement-${encodeURIComponent(announcementId)}`;
}

/** The fixed cost itself; `/expenses?recurring=` would open a filled-in new expense instead. */
export function recurringExpenseHref(recurringId: string): string {
	return `/recurring?highlight=${encodeURIComponent(recurringId)}`;
}
