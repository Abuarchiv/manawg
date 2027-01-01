import { parseAuditMetadata } from '@/core/audit-messages';
import { ACTIVITY_LIMIT, type FeedActivityItem as ActivityItem } from './activity-types';
import type { PrimaryRows, SecondaryRows } from './dashboard-queries';

// Code points, not UTF-16 units: slicing mid-surrogate leaves a broken "�". Ends after a whole word;
// one that is longer than the limit itself is cut where it is.
function clip(text: string, max: number): string {
	const chars = Array.from(text);
	if (chars.length <= max) return text;
	const whole = chars
		.slice(0, max + 1)
		.join('')
		.replace(/[,;:–-]*\s+\S*$/, '');
	return `${whole.length > max / 2 ? whole : chars.slice(0, max).join('')}…`;
}

export type { ActivityItem };

/**
 * What the start page tells: expenses paid, things bought, posts and chores done, newest first.
 * Edits and settings stay out, so a busy afternoon of them does not push the flat's news away;
 * the full history has its own page.
 */
export function buildDashboardActivity(
	rows: Pick<PrimaryRows, 'recentExpenses' | 'recentShopping' | 'announcementRows'> &
		Pick<SecondaryRows, 'choreAudits'>,
	memberById: ReadonlyMap<string, { name: string }>,
	shareCode: string,
): ActivityItem[] {
	const base = `/wg/${encodeURIComponent(shareCode)}`;
	const entry = (
		kind: ActivityItem['kind'],
		at: Date,
		memberId: string,
		subject: string,
		href: string,
	): ActivityItem => ({
		kind,
		timestamp: at.toISOString(),
		memberId,
		memberName: memberById.get(memberId)?.name ?? '—',
		text: subject,
		subject,
		href: `${base}/${href}`,
	});
	const activity: ActivityItem[] = [];
	for (const e of rows.recentExpenses.slice(0, ACTIVITY_LIMIT)) {
		activity.push({
			...entry(
				'expense',
				e.occurredAt,
				e.paidByMemberId,
				e.description,
				`expenses?highlight=${e.id}`,
			),
			authorMemberId: e.authorMemberId,
			amountCents: e.amountCents,
			currency: e.currency,
		});
	}
	for (const s of rows.recentShopping) {
		if (!s.boughtAt) continue;
		// A purchase belongs to the buyer, not to whoever added the item.
		const buyer = s.boughtByMemberId ?? s.addedByMemberId;
		activity.push(entry('shopping', s.boughtAt, buyer, s.name, `shopping?highlight=${s.id}`));
	}
	for (const a of rows.announcementRows) {
		activity.push({
			...entry(
				'announcement',
				a.createdAt,
				a.authorMemberId,
				clip(a.content, 180),
				`pinboard#announcement-${a.id}`,
			),
			postKind: a.kind,
			comments: a.comments,
			...(a.answer
				? {
						answer: {
							memberName: memberById.get(a.answer.memberId)?.name ?? '—',
							text: clip(a.answer.text, 120),
							timestamp: new Date(a.answer.at).toISOString(),
						},
					}
				: {}),
		});
	}
	const undone = new Set<string>();
	for (const audit of rows.choreAudits) {
		const chore = audit.entityId ?? '';
		// Newest first: an undo is met before the completion it takes back.
		if (audit.eventType === 'chore.completion_undone') undone.add(chore);
		else if (!undone.delete(chore) && audit.memberId) {
			const title = parseAuditMetadata(audit.metadataJson)?.title;
			if (typeof title === 'string')
				activity.push(
					entry('chore', audit.createdAt, audit.memberId, title, `chores?highlight=${chore}`),
				);
		}
	}
	// One trip to the shop is many purchases, but a single line on the page: they do not count here.
	let others = 0;
	return activity
		.sort((a, b) => b.timestamp.localeCompare(a.timestamp))
		.filter(({ kind }) => {
			if (kind !== 'shopping') others += 1;
			return others <= ACTIVITY_LIMIT;
		});
}
