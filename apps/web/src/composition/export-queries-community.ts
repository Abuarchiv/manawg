import { asc, desc, eq } from 'drizzle-orm';
import {
	auditFeedMessage,
	isPassiveAuditEvent,
	parseAuditMetadata,
	type RenderContext,
} from '@/core/audit-messages';
import {
	announcementComments,
	announcements,
	auditEvents,
	db,
	wgChatMessages,
	wgEvents,
} from '@/core/db';
import { feedAuditCondition } from '@/core/db/feed-audit-filter';
import { serverRenderContext } from '@/core/i18n/render-context';
import { joinedNames, systemAmountText } from '@/features/chat/chat-system';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import type { ExportPage } from './export-queries-types';

export async function fetchAnnouncementRows(wgId: string, page: ExportPage) {
	return db
		.select({
			id: announcements.id,
			content: announcements.content,
			kind: announcements.kind,
			status: announcements.status,
			authorMemberId: announcements.authorMemberId,
			imageUrl: announcements.imageUrl,
			pinnedAt: announcements.pinnedAt,
			resolvedAt: announcements.resolvedAt,
			resolvedByMemberId: announcements.resolvedByMemberId,
			createdAt: announcements.createdAt,
		})
		.from(announcements)
		.where(eq(announcements.wgId, wgId))
		.orderBy(desc(announcements.createdAt), desc(announcements.id))
		.limit(page.limit)
		.offset(page.offset);
}
export function mapAnnouncementRows(
	announcementRows: Awaited<ReturnType<typeof fetchAnnouncementRows>>,
	memberById: Map<string, string>,
) {
	return announcementRows.map((item) => ({
		id: item.id,
		content: item.content,
		kind: item.kind,
		status: item.status,
		authorName: memberById.get(item.authorMemberId) ?? '',
		imageUrl: item.imageUrl ?? '',
		pinnedAt: item.pinnedAt?.toISOString() ?? '',
		resolvedAt: item.resolvedAt?.toISOString() ?? '',
		resolvedByName: item.resolvedByMemberId ? (memberById.get(item.resolvedByMemberId) ?? '') : '',
		createdAt: item.createdAt.toISOString(),
	}));
}

export async function fetchAnnouncementCommentRows(wgId: string, page: ExportPage) {
	// Comments carry no wg id of their own; the WG scope comes from their post.
	return db
		.select({
			id: announcementComments.id,
			announcementId: announcementComments.announcementId,
			memberId: announcementComments.memberId,
			content: announcementComments.content,
			createdAt: announcementComments.createdAt,
		})
		.from(announcementComments)
		.innerJoin(announcements, eq(announcementComments.announcementId, announcements.id))
		.where(eq(announcements.wgId, wgId))
		.orderBy(asc(announcementComments.createdAt), asc(announcementComments.id))
		.limit(page.limit)
		.offset(page.offset);
}
export function mapAnnouncementCommentRows(
	commentRows: Awaited<ReturnType<typeof fetchAnnouncementCommentRows>>,
	memberById: Map<string, string>,
) {
	return commentRows.map((comment) => ({
		id: comment.id,
		announcementId: comment.announcementId,
		authorName: memberById.get(comment.memberId) ?? '',
		content: comment.content,
		createdAt: comment.createdAt.toISOString(),
	}));
}

export async function fetchEventRows(wgId: string, page: ExportPage) {
	return db
		.select({
			id: wgEvents.id,
			title: wgEvents.title,
			description: wgEvents.description,
			startsAt: wgEvents.startsAt,
			endsAt: wgEvents.endsAt,
			allDay: wgEvents.allDay,
			location: wgEvents.location,
			recurrence: wgEvents.recurrence,
			createdByMemberId: wgEvents.createdByMemberId,
			createdAt: wgEvents.createdAt,
		})
		.from(wgEvents)
		.where(eq(wgEvents.wgId, wgId))
		.orderBy(asc(wgEvents.startsAt), asc(wgEvents.id))
		.limit(page.limit)
		.offset(page.offset);
}
export function mapEventRows(
	eventRows: Awaited<ReturnType<typeof fetchEventRows>>,
	memberById: Map<string, string>,
) {
	return eventRows.map((event) => ({
		id: event.id,
		title: event.title,
		description: event.description ?? '',
		startsAt: event.startsAt.toISOString(),
		endsAt: event.endsAt?.toISOString() ?? '',
		allDay: event.allDay,
		location: event.location ?? '',
		recurrence: event.recurrence ?? '',
		createdByName: event.createdByMemberId ? (memberById.get(event.createdByMemberId) ?? '') : '',
		createdAt: event.createdAt.toISOString(),
	}));
}

export async function fetchChatMessageRows(wgId: string, page: ExportPage) {
	return db
		.select({
			id: wgChatMessages.id,
			senderMemberId: wgChatMessages.senderMemberId,
			kind: wgChatMessages.kind,
			body: wgChatMessages.body,
			systemKind: wgChatMessages.systemKind,
			systemPayload: wgChatMessages.systemPayload,
			imageUrl: wgChatMessages.imageUrl,
			replyToMessageId: wgChatMessages.replyToMessageId,
			editedAt: wgChatMessages.editedAt,
			deletedAt: wgChatMessages.deletedAt,
			createdAt: wgChatMessages.createdAt,
		})
		.from(wgChatMessages)
		.where(eq(wgChatMessages.wgId, wgId))
		.orderBy(asc(wgChatMessages.createdAt), asc(wgChatMessages.id))
		.limit(page.limit)
		.offset(page.offset);
}

/** What the chat shows for a notice of the app; its row has no text of its own. */
function systemMessage(kind: string, payload: unknown, locale: Locale): Message {
	const data = (payload ?? {}) as Record<string, unknown>;
	const text = <T>(key: string, fallback: T) => {
		const value = data[key];
		return typeof value === 'string' && value.trim() ? value.trim() : fallback;
	};
	const someone: Message = { key: 'chat.system.someone' };
	const anExpense: Message = { key: 'chat.system.anExpense' };
	const actor = text('actorName', someone);
	switch (kind) {
		case 'member.joined':
			return {
				key: 'chat.system.joined',
				values: { name: joinedNames(data)[0] ?? someone, count: 1 },
			};
		case 'member.left':
			return { key: 'chat.system.left', values: { name: text('name', someone) } };
		case 'expense.created': {
			const description = text('description', anExpense);
			const amount = systemAmountText(data, locale);
			return amount
				? { key: 'chat.system.expenseCreated', values: { actor, description, amount } }
				: { key: 'chat.system.expenseCreatedNoAmount', values: { actor, description } };
		}
		case 'chore.completed': {
			const title = text('title', null);
			return title
				? { key: 'chat.system.choreCompleted', values: { actor, title } }
				: { key: 'chat.system.choreCompletedNoTitle', values: { actor } };
		}
		default:
			return { key: 'chat.system.unknown' };
	}
}

export function mapChatMessageRows(
	messageRows: Awaited<ReturnType<typeof fetchChatMessageRows>>,
	memberById: Map<string, string>,
	locale: Locale,
	timeZone: string,
) {
	const { render } = serverRenderContext(locale, timeZone);
	const system = render({ key: 'audit.timeline.system' });
	return messageRows.map((message) => {
		// Same rule as the chat read path (sanitizeChatMessageForRead): a
		// deleted message keeps its row but must never hand out its text or image.
		const deleted = message.deletedAt !== null;
		return {
			id: message.id,
			createdAt: message.createdAt.toISOString(),
			senderName: message.senderMemberId ? (memberById.get(message.senderMemberId) ?? '') : system,
			kind: message.kind,
			body: deleted
				? null
				: message.systemKind
					? render(systemMessage(message.systemKind, message.systemPayload, locale))
					: message.body,
			imageUrl: deleted ? '' : (message.imageUrl ?? ''),
			editedAt: message.editedAt?.toISOString() ?? null,
			deletedAt: message.deletedAt?.toISOString() ?? null,
			replyToMessageId: message.replyToMessageId,
		};
	});
}

// Every member may export, so the dump leaves out the same private events as the shared feed.
export async function fetchAuditRows(wgId: string, page: ExportPage) {
	return db
		.select({
			id: auditEvents.id,
			memberId: auditEvents.memberId,
			eventType: auditEvents.eventType,
			entityType: auditEvents.entityType,
			summary: auditEvents.summary,
			metadataJson: auditEvents.metadataJson,
			createdAt: auditEvents.createdAt,
		})
		.from(auditEvents)
		.where(feedAuditCondition(wgId))
		.orderBy(desc(auditEvents.createdAt), desc(auditEvents.id))
		.limit(page.limit)
		.offset(page.offset);
}
export function mapAuditRows(
	auditRows: Awaited<ReturnType<typeof fetchAuditRows>>,
	memberById: Map<string, string>,
	locale: Locale,
	timeZone: string,
) {
	const ctx = serverRenderContext(locale, timeZone);
	const system = ctx.render({ key: 'audit.timeline.system' });
	return auditRows.map((item) => {
		const memberName = item.memberId ? (memberById.get(item.memberId) ?? '') : system;
		return {
			id: item.id,
			eventType: item.eventType,
			entityType: item.entityType,
			memberName,
			summary: auditSummaryText(item, memberName, locale, ctx),
			createdAt: item.createdAt.toISOString(),
		};
	});
}

/**
 * The stored sentence is the German text as written; other languages render it again from the
 * event parameters and fall back to the stored text for rows that lack them.
 */
function auditSummaryText(
	item: { eventType: string; summary: string; metadataJson: string | null },
	actorName: string,
	locale: Locale,
	ctx: RenderContext,
): string {
	if (locale === 'de') return item.summary;
	const feed = auditFeedMessage(
		item.eventType,
		parseAuditMetadata(item.metadataJson),
		locale,
		false,
	);
	if (!feed) return item.summary;
	return ctx.render(
		isPassiveAuditEvent(item.eventType)
			? feed
			: { key: 'audit.summary', values: { actorName, text: feed } },
	);
}
