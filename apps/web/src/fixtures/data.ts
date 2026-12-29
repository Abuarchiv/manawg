// In-memory WGs, dashboard and chat for the database-free Playwright build.

import type { DashboardData } from '@/composition/dashboard-data';
import type { wgChatMessages } from '@/core/db';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import { DEFAULT_TIME_ZONE } from '@/core/validators/time-zone';

export const E2E_EXISTING_WG = {
	id: '989ac820-58b7-431f-9c65-28721264f333',
	shareCode: 'MTE8PZAT',
	name: 'Kastanienallee 12',
	member: {
		id: '7d898f9e-5ad7-4f5d-abed-8c3e99a76973',
		name: 'Jonas',
		color: '#6d5efc',
	},
} as const;

/** The account the fixture API answers as; the layout and `GET /api/wg/[code]` report it as `authUserId`. */
export const FIXTURE_AUTH_USER_ID = 'fixture-auth-user';

export const E2E_CREATED_WG = {
	id: 'f3cfbb01-844c-4ba6-9ea7-0ee8d68b0d83',
	shareCode: 'SMKETEST',
	member: {
		id: 'a2c3f1b7-2fd9-476b-9e25-a1c8c0115db1',
		color: '#0ea5e9',
	},
} as const;

/** A flat in a currency without decimals. */
export const E2E_YEN_WG = {
	id: '6a1f4c52-9b0e-4f57-8c3d-2e7a5d90b1c4',
	shareCode: 'YENYEN22',
	member: {
		id: '41d9c7a8-5e26-4b0f-a3c1-7f8e2d6b9a05',
		color: '#0ea5e9',
	},
} as const;

export const E2E_CHORE_ID = 'dc02a93f-59f6-4cf9-80a7-53d4a407cb49';
export const E2E_RECURRING_EXPENSE_ID = 'a1ef32d5-d40a-4df2-9977-7684dce7df3f';

/** 22-character fixture invitations: the first joins `E2E_EXISTING_WG`, the second has expired. */
export const E2E_INVITE_TOKEN = 'fixture-invite-token01';
export const E2E_EXPIRED_INVITE_TOKEN = 'expired-invite-token-1';

export interface E2EWgFixture {
	id: string;
	name: string;
	shareCode: string;
	currency: string;
	timeZone: string;
	members: Array<{ id: string; name: string; color: string | null }>;
}

export function getE2EWgFixture(code: string): E2EWgFixture | null {
	if (code === E2E_EXISTING_WG.shareCode) {
		return {
			id: E2E_EXISTING_WG.id,
			name: E2E_EXISTING_WG.name,
			shareCode: E2E_EXISTING_WG.shareCode,
			currency: DEFAULT_CURRENCY,
			timeZone: DEFAULT_TIME_ZONE,
			members: [
				E2E_EXISTING_WG.member,
				{ id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55', name: 'Mina', color: '#0f766e' },
			],
		};
	}

	if (code === E2E_CREATED_WG.shareCode) {
		return {
			id: E2E_CREATED_WG.id,
			name: 'Smoke Test WG',
			shareCode: E2E_CREATED_WG.shareCode,
			currency: DEFAULT_CURRENCY,
			timeZone: DEFAULT_TIME_ZONE,
			members: [{ ...E2E_CREATED_WG.member, name: 'Smoke Tester' }],
		};
	}

	if (code === E2E_YEN_WG.shareCode) {
		return {
			id: E2E_YEN_WG.id,
			name: 'Yen WG',
			shareCode: E2E_YEN_WG.shareCode,
			currency: 'JPY',
			timeZone: DEFAULT_TIME_ZONE,
			members: [
				{ ...E2E_YEN_WG.member, name: 'Yuki' },
				{ id: '9c3e5b17-0d4a-4c86-b2f9-18a6e4d7c350', name: 'Ren', color: '#0f766e' },
			],
		};
	}

	return null;
}

export function buildE2EDashboardData(code: string): DashboardData {
	const now = Date.now();
	const day = 86_400_000;
	const actor =
		code === E2E_CREATED_WG.shareCode
			? { ...E2E_CREATED_WG.member, name: 'Smoke Tester' }
			: E2E_EXISTING_WG.member;

	return {
		generatedAt: new Date(now).toISOString(),
		balances: [
			{
				memberId: actor.id,
				memberName: actor.name,
				color: actor.color,
				currency: DEFAULT_CURRENCY,
				paidCents: 3290,
				owedCents: 0,
				balanceCents: 3290,
			},
		],
		spendByDay: Array.from({ length: 14 }, (_, idx) => ({
			date: new Date(now - (13 - idx) * day).toISOString().slice(0, 10),
			currency: DEFAULT_CURRENCY,
			timeZone: DEFAULT_TIME_ZONE,
			cents: idx === 13 ? 3290 : 0,
		})),
		totalSpendByCurrency: { EUR: 3290 },
		weekSpendByCurrency: { EUR: 3290 },
		monthSpendByCurrency: { EUR: 3290 },
		openShoppingCount: 1,
		openShoppingTop: ['Hafermilch'],
		dueChores: [
			{
				id: E2E_CHORE_ID,
				title: 'Bad putzen',
				assignedMemberId: actor.id,
				assignedMemberName: actor.name,
				assignedColor: actor.color,
				nextDueAt: new Date(now + day).toISOString(),
				overdue: false,
			},
		],
		activity: [
			{
				kind: 'expense',
				timestamp: new Date(now).toISOString(),
				memberId: actor.id,
				memberName: actor.name,
				text: 'Internet',
				amountCents: 3290,
			},
		],
		myOpenAnnouncements: [],
		dueRecurringExpenses: [
			{
				id: E2E_RECURRING_EXPENSE_ID,
				description: 'Internet',
				authorMemberId: actor.id,
				amountCents: 3290,
				currency: DEFAULT_CURRENCY,
				nextDueAt: new Date(now - day).toISOString(),
				payer: { name: actor.name, isCurrentMember: true },
			},
		],
		absentMembers: [],
		setup: {
			choreCount: 1,
			hasExpense: true,
			hasShoppingItem: true,
			hasAnnouncement: false,
			notificationsEnabled: true,
		},
	};
}

type ChatMessageRow = typeof wgChatMessages.$inferSelect;

export function buildE2EChatMessages(wgId: string): ChatMessageRow[] {
	const now = Date.now();
	return [
		{
			id: '1c2c9254-5945-4774-9f03-d12e772d3a6f',
			wgId,
			senderMemberId: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
			kind: 'text',
			body: 'Das ist eine ziemlich lange Chat-Nachricht mit einem_sehr_langen_ununterbrochenen_Wort_das_trotzdem_nicht_die_mobile_Ansicht_sprengen_darf.',
			imageUrl: null,
			replyToMessageId: null,
			systemKind: null,
			systemPayload: null,
			createdAt: new Date(now - 120_000),
			editedAt: null,
			deletedAt: null,
		},
		{
			id: '8c1bb4a9-4722-42fe-bb86-aebf2e2d5b11',
			wgId,
			senderMemberId: E2E_EXISTING_WG.member.id,
			kind: 'text',
			body: 'Alles klar, ich bringe Hafermilch mit.',
			imageUrl: null,
			replyToMessageId: '1c2c9254-5945-4774-9f03-d12e772d3a6f',
			systemKind: null,
			systemPayload: null,
			createdAt: new Date(now - 60_000),
			editedAt: null,
			deletedAt: null,
		},
	] as ChatMessageRow[];
}
