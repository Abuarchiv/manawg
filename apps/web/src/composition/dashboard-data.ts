import { getAbsentMemberIds } from '@/features/chores/absence';
import { getChoreStatus } from '@/features/chores/chore-status';
import { getDueRecurringExpenses } from '@/features/expenses/recurring-expenses';
import type { MemberBalance } from './dashboard-balances';
import { computeMemberBalances } from './dashboard-balances';
import { type ActivityItem, buildDashboardActivity } from './dashboard-feed';
import { loadPrimaryRows, loadSecondaryRows } from './dashboard-queries';
import {
	type CurrencyTotals,
	type DaySpend,
	dashboardSpendSince,
	summarizeDashboardSpend,
} from './dashboard-spend';

export interface ChoreDue {
	id: string;
	title: string;
	assignedMemberId: string | null;
	assignedMemberName: string | null;
	assignedColor: string | null;
	nextDueAt: string;
	overdue: boolean;
	updatedAt?: string;
}

interface DashboardSetup {
	choreCount: number;
	hasExpense: boolean;
	hasShoppingItem: boolean;
	hasAnnouncement: boolean;
	notificationsEnabled: boolean;
}

export interface DashboardData {
	/** Server time the payload was built at; the start page's last-visit marker is kept in it. */
	generatedAt: string;
	balances: MemberBalance[];
	spendByDay: DaySpend[];
	totalSpendByCurrency: CurrencyTotals;
	weekSpendByCurrency: CurrencyTotals;
	monthSpendByCurrency: CurrencyTotals;
	openShoppingCount: number;
	openShoppingTop: string[];
	dueChores: ChoreDue[];
	activity: ActivityItem[];
	myOpenAnnouncements: Array<{
		id: string;
		kind: string;
		content: string;
		authorMemberId: string;
		createdAt: string;
	}>;
	dueRecurringExpenses: Array<{
		id: string;
		description: string;
		authorMemberId: string;
		amountCents: number;
		currency: string;
		nextDueAt: string;
		payer?: { name: string; isCurrentMember: boolean };
	}>;
	absentMembers: Array<{
		id: string;
		memberId: string;
		name: string;
		endDate: string;
		isCurrentMember: boolean;
	}>;
	setup: DashboardSetup;
}

function getCurrentAbsenceRowsByMember<
	TRow extends { memberId: string; startDate: Date; endDate: Date },
>(absenceRows: TRow[], nowMs: number): Map<string, TRow> {
	const currentRows = absenceRows
		.filter((item) => item.startDate.getTime() <= nowMs && item.endDate.getTime() >= nowMs)
		.sort((a, b) => b.startDate.getTime() - a.startDate.getTime());
	const currentByMember = new Map<string, TRow>();
	for (const item of currentRows) {
		if (!currentByMember.has(item.memberId)) currentByMember.set(item.memberId, item);
	}
	return currentByMember;
}

export function buildDueChores(
	choreRows: Array<{
		id: string;
		title: string;
		nextDueAt: Date;
		assignedMemberId: string | null;
		updatedAt?: Date;
	}>,
	memberById: Map<string, { name: string; color: string | null }>,
	now: Date,
	zone: string,
): ChoreDue[] {
	return choreRows
		.map((c) => {
			const assigned = c.assignedMemberId ? (memberById.get(c.assignedMemberId) ?? null) : null;
			return {
				id: c.id,
				title: c.title,
				assignedMemberId: c.assignedMemberId,
				assignedMemberName: assigned?.name ?? null,
				assignedColor: assigned?.color ?? null,
				nextDueAt: c.nextDueAt.toISOString(),
				...(c.updatedAt && { updatedAt: c.updatedAt.toISOString() }),
				// Calendar-day based like the chore pages: due earlier today is not a gap yet.
				overdue: getChoreStatus(c.nextDueAt.toISOString(), zone, now.getTime()).state === 'overdue',
			};
		})
		.sort((a, b) => a.nextDueAt.localeCompare(b.nextDueAt));
}

export async function loadDashboardData(
	{ id: wgId, timeZone: zone }: { id: string; timeZone: string },
	currentMemberId?: string | null,
	shareCode = '',
): Promise<DashboardData> {
	const now = new Date();

	const [primary, secondary] = await Promise.all([
		loadPrimaryRows(wgId, dashboardSpendSince(zone, now)),
		loadSecondaryRows(wgId, currentMemberId),
	]);
	const {
		memberRows,
		recentExpenses,
		openDebts,
		paymentRows,
		openShopping,
		recentShopping,
		choreRows,
		announcementRows,
		payerTotals,
		spendRows,
	} = primary;

	const memberById = new Map(memberRows.map((m) => [m.id, m]));

	const balances = computeMemberBalances(memberRows, payerTotals, openDebts, paymentRows);

	const spendSummary = summarizeDashboardSpend(spendRows, zone, now, payerTotals);

	const openShoppingTop = openShopping
		.slice(0, 8)
		// Several names fill the line; how much of each is on the list itself.
		.map((s) => (s.quantity && openShopping.length === 1 ? `${s.name} (${s.quantity})` : s.name));

	const dueChores = buildDueChores(choreRows, memberById, now, zone);

	const {
		myOpenAnnouncements,
		absenceRows,
		recurringRows,
		choreAudits,
		currentMemberNotification,
	} = secondary;
	const dueRecurringExpenses = getDueRecurringExpenses(
		recurringRows
			.filter((item) => item.pausedAt === null)
			.map((item) => {
				const payer = memberById.get(item.paidByMemberId);
				return {
					id: item.id,
					description: item.description,
					authorMemberId: item.createdByMemberId,
					amountCents: item.amountCents,
					currency: item.currency,
					nextDueAt: item.nextDueAt.toISOString(),
					...(payer && {
						payer: { name: payer.name, isCurrentMember: payer.id === currentMemberId },
					}),
				};
			}),
		now.getTime(),
	);
	const absentMemberIds = getAbsentMemberIds(
		absenceRows.map((item) => ({
			memberId: item.memberId,
			startDate: item.startDate.toISOString(),
			endDate: item.endDate.toISOString(),
		})),
		zone,
		now.getTime(),
	);
	const currentAbsenceByMember = getCurrentAbsenceRowsByMember(absenceRows, now.getTime());
	const absentMembers = absentMemberIds
		.map((memberId) => {
			const absence = currentAbsenceByMember.get(memberId);
			const member = memberById.get(memberId);
			if (!absence || !member) return null;
			return {
				id: absence.id,
				memberId,
				name: member.name,
				endDate: absence.endDate.toISOString(),
				isCurrentMember: memberId === currentMemberId,
			};
		})
		.filter((item): item is NonNullable<typeof item> => item !== null);
	const hasAnnouncement = announcementRows.length > 0;
	const currentMember = currentMemberId ? (memberById.get(currentMemberId) ?? null) : null;

	return {
		generatedAt: now.toISOString(),
		balances: [...balances].sort((a, b) => Math.abs(b.balanceCents) - Math.abs(a.balanceCents)),
		...spendSummary,
		openShoppingCount: openShopping.length,
		openShoppingTop,
		dueChores,
		activity: buildDashboardActivity(
			{ recentExpenses, recentShopping, announcementRows, choreAudits },
			memberById,
			shareCode,
		),
		myOpenAnnouncements: myOpenAnnouncements.map((item) => ({
			...item,
			createdAt: item.createdAt.toISOString(),
		})),
		dueRecurringExpenses,
		absentMembers,
		setup: {
			choreCount: choreRows.length,
			hasExpense: payerTotals.length > 0,
			hasShoppingItem: openShopping.length > 0 || recentShopping.length > 0,
			hasAnnouncement,
			notificationsEnabled: Boolean(currentMember && currentMemberNotification?.pushOptIn),
		},
	};
}
