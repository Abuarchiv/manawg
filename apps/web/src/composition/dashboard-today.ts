import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import { formatShortDate, parseTimestamp } from '@/core/utils/time';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { simplifyDebts } from '@/features/expenses/debt-reduction';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';

type TodayImportantKind =
	| 'chore'
	| 'shopping'
	| 'announcement'
	| 'debt'
	| 'recurring'
	| 'absence'
	| 'event';

/** Names the shopping row lists; the count below says how many there are. */
const SHOPPING_NAMES = 3;

/** Unassigned chores named on the start page; the cleaning plan has the rest. */
const FREE_CHORES = 3;

export interface TodayImportantItem {
	kind: TodayImportantKind;
	/** User content (a chore or post title) stays a string; generated copy is a message. */
	title: string | Message;
	detail: string | Message;
	href: string;
	tone: 'danger' | 'accent' | 'neutral';
	isPersonal: boolean;
	entityId?: string;
	expectedNextDueAt?: string;
	expectedAssignedMemberId?: string | null;
	/** Version of the chore, so taking it over does not overwrite a newer save. */
	expectedUpdatedAt?: string;
	amountCents?: number;
	currency?: string;
	/** The amount as a sentence that says it all, so the title stands alone. */
	sum?: Message;
	/** Whom an open amount concerns. */
	people?: string[];
}

export interface TodayImportantInput {
	shareCode: string;
	currentMemberId: string;
	openShoppingCount: number;
	openShoppingTop: string[];
	dueChores: Array<{
		id: string;
		title: string;
		nextDueAt: string;
		overdue: boolean;
		assignedMemberId?: string | null;
		assignedMemberName?: string | null;
		updatedAt?: string;
	}>;
	myOpenAnnouncements: Array<{
		id: string;
		kind: string;
		content: string;
		/** Absent on servers before this field. */
		authorMemberId?: string;
	}>;
	balances?: Array<{
		memberId: string;
		memberName: string;
		color: string | null;
		balanceCents: number;
		currency: string;
	}>;
	dueRecurringExpenses?: Array<{
		id: string;
		description: string;
		/** Absent on servers before this field. */
		authorMemberId?: string;
		amountCents: number;
		currency?: string;
		nextDueAt?: string;
		payer?: { name: string; isCurrentMember: boolean };
	}>;
	absentMembers?: Array<{
		id?: string;
		memberId: string;
		name: string;
		endDate: string;
		isCurrentMember: boolean;
	}>;
	now?: number;
	timeZone: string;
	/** Language of the amounts and dates inside the messages. */
	locale?: Locale;
}

function dueLabel(iso: string, now: number, zone: string): Message {
	const days = calendarDayDistance(iso, now, zone);
	if (days === null) return { key: 'home.due.checkDate' };
	if (days < 0) return { key: 'home.due.overdue', values: { count: Math.abs(days) } };
	if (days === 0) return { key: 'home.due.today' };
	if (days === 1) return { key: 'home.due.tomorrow' };
	return { key: 'home.due.inDays', values: { count: days } };
}

function choreUrgency(iso: string, now: number, zone: string): number {
	const days = calendarDayDistance(iso, now, zone);
	if (days === null) return 4;
	if (days < 0) return 0;
	if (days === 0) return 1;
	if (days <= 3) return 2;
	return 3;
}

export function getTodayImportantItems(input: TodayImportantInput): TodayImportantItem[] {
	const now = input.now ?? Date.now();
	const zone = input.timeZone;
	const locale = input.locale ?? 'de';
	const base = `/wg/${encodeURIComponent(input.shareCode)}`;
	const ranked: Array<{
		item: TodayImportantItem;
		urgency: number;
		isPersonal: boolean;
		dueAt: number;
		kindOrder: number;
		index: number;
	}> = [];

	const choreItems = input.dueChores
		.map((chore, index) => {
			const urgency = choreUrgency(chore.nextDueAt, now, zone);
			const isPersonal = chore.assignedMemberId === input.currentMemberId;
			const due = dueLabel(chore.nextDueAt, now, zone);
			const owner: string | Message = chore.assignedMemberName ?? { key: 'home.today.unassigned' };
			const detail: Message = isPersonal
				? due
				: { key: 'home.today.choreDetail', values: { owner, due } };
			return {
				item: {
					kind: 'chore' as const,
					title: chore.title,
					detail,
					href: `${base}/chores?highlight=${encodeURIComponent(chore.id)}`,
					tone: urgency === 0 ? ('danger' as const) : ('accent' as const),
					isPersonal,
					entityId: chore.id,
					expectedNextDueAt: chore.nextDueAt,
					expectedAssignedMemberId: chore.assignedMemberId ?? null,
					...(chore.updatedAt && { expectedUpdatedAt: chore.updatedAt }),
				},
				urgency,
				isPersonal,
				dueAt: parseTimestamp(chore.nextDueAt) ?? Number.POSITIVE_INFINITY,
				index,
			};
		})
		.filter(({ urgency }) => urgency !== 3)
		.map(({ item, urgency, isPersonal, dueAt, index }) => ({
			item,
			urgency,
			isPersonal,
			dueAt,
			kindOrder: 0,
			index,
		}));
	ranked.push(...choreItems);

	if (input.openShoppingCount > 0) {
		ranked.push({
			item: {
				kind: 'shopping',
				title:
					input.openShoppingCount === 1
						? { key: 'home.today.itemMissing', values: { name: input.openShoppingTop[0] ?? '' } }
						: input.openShoppingTop.slice(0, SHOPPING_NAMES).join(', '),
				detail: { key: 'home.today.shoppingDetail', values: { count: input.openShoppingCount } },
				href: `${base}/shopping`,
				tone: 'neutral',
				isPersonal: false,
			},
			urgency: 3,
			isPersonal: false,
			dueAt: Number.POSITIVE_INFINITY,
			kindOrder: 2,
			index: 0,
		});
	}

	for (const [index, announcement] of input.myOpenAnnouncements.entries()) {
		ranked.push({
			item: {
				kind: 'announcement',
				// The first line is the heading of a post; run together, two lines read as one sentence.
				title: announcement.content.trim().split('\n', 1)[0] ?? '',
				detail: {
					key:
						announcement.kind === 'request'
							? 'home.today.takeoverOpen'
							: 'home.today.noticeboardOpen',
				},
				href: `${base}/pinboard#announcement-${encodeURIComponent(announcement.id)}`,
				tone: 'accent',
				isPersonal: true,
				entityId: announcement.id,
			},
			urgency: 3,
			isPersonal: true,
			dueAt: Number.POSITIVE_INFINITY,
			kindOrder: 1,
			index,
		});
	}

	for (const [index, recurring] of (input.dueRecurringExpenses ?? []).entries()) {
		const urgency =
			recurring.nextDueAt === undefined ? 0 : choreUrgency(recurring.nextDueAt, now, zone);
		ranked.push({
			item: {
				kind: 'recurring',
				title: recurring.description,
				detail: recurring.nextDueAt
					? {
							key: 'home.today.recurringDue',
							values: { due: dueLabel(recurring.nextDueAt, now, zone) },
						}
					: { key: 'home.today.recurring' },
				href: `${base}/expenses?recurring=${encodeURIComponent(recurring.id)}`,
				tone: urgency === 0 ? 'danger' : 'accent',
				isPersonal: false,
				entityId: recurring.id,
				amountCents: recurring.amountCents,
				currency: normalizeCurrency(recurring.currency),
				...(recurring.payer &&
					recurring.nextDueAt && {
						sum: {
							key: 'home.today.recurringSum',
							values: {
								amount: formatMoney(recurring.amountCents, normalizeCurrency(recurring.currency), {
									locale,
								}),
								self: recurring.payer.isCurrentMember ? 'yes' : 'no',
								name: recurring.payer.name,
								due: dueLabel(recurring.nextDueAt, now, zone),
							},
						},
					}),
			},
			urgency,
			isPersonal: false,
			dueAt: recurring.nextDueAt
				? (parseTimestamp(recurring.nextDueAt) ?? Number.POSITIVE_INFINITY)
				: Number.POSITIVE_INFINITY,
			kindOrder: 1,
			index,
		});
	}

	const balances = (input.balances ?? []).map(({ balanceCents, ...balance }) => ({
		...balance,
		cents: balanceCents,
	}));
	// Debts in one direction and currency share a row; the money page keeps the people apart.
	const debts = new Map<
		string,
		{ outgoing: boolean; currency: string; cents: number; people: string[] }
	>();
	for (const debt of simplifyDebts(balances)) {
		const outgoing = debt.fromId === input.currentMemberId;
		if (!outgoing && debt.toId !== input.currentMemberId) continue;
		const currency = normalizeCurrency(debt.currency);
		const key = `settlement:${outgoing}:${currency}`;
		const sum = debts.get(key) ?? { outgoing, currency, cents: 0, people: [] };
		sum.cents += debt.cents;
		sum.people.push(outgoing ? debt.toName : debt.fromName);
		debts.set(key, sum);
	}
	for (const [index, [key, { outgoing, currency, cents, people }]] of [...debts].entries()) {
		ranked.push({
			item: {
				kind: 'debt',
				title: { key: outgoing ? 'home.today.youOwe' : 'home.today.youGet' },
				detail: outgoing
					? listFormat(locale).format(people)
					: { key: 'home.today.fromPeople', values: { names: listFormat(locale).format(people) } },
				href: `${base}/expenses`,
				tone: outgoing ? 'danger' : 'neutral',
				isPersonal: true,
				entityId: key,
				amountCents: outgoing ? -cents : cents,
				currency,
				people,
			},
			urgency: outgoing ? 2 : 3,
			isPersonal: true,
			dueAt: Number.POSITIVE_INFINITY,
			kindOrder: outgoing ? 1 : 2,
			index,
		});
	}

	for (const [index, absence] of (input.absentMembers ?? []).entries()) {
		ranked.push({
			item: {
				kind: 'absence',
				title: {
					key: 'home.today.absent',
					values: { self: absence.isCurrentMember ? 'yes' : 'no', name: absence.name },
				},
				detail: {
					key: 'home.today.until',
					values: { date: formatShortDate(absence.endDate, zone, locale) },
				},
				href: absence.id
					? `${base}/chores?panel=absences&absence=${encodeURIComponent(absence.id)}`
					: `${base}/chores?panel=absences`,
				tone: 'neutral',
				isPersonal: absence.isCurrentMember,
				...(absence.id ? { entityId: absence.id } : {}),
			},
			urgency: 3,
			isPersonal: absence.isCurrentMember,
			dueAt: Number.POSITIVE_INFINITY,
			kindOrder: 3,
			index,
		});
	}

	return ranked
		.sort(
			(a, b) =>
				a.urgency - b.urgency ||
				Number(b.isPersonal) - Number(a.isPersonal) ||
				a.dueAt - b.dueAt ||
				a.kindOrder - b.kindOrder ||
				a.index - b.index,
		)
		.map(({ item }) => item);
}

/** A chore nobody is on that is due today or overdue; the member can take it over. */
export function isFreeDueChore(item: TodayImportantItem, zone: string, now = Date.now()): boolean {
	if (item.kind !== 'chore' || item.expectedAssignedMemberId !== null) return false;
	const days = calendarDayDistance(item.expectedNextDueAt ?? '', now, zone);
	return days !== null && days <= 0;
}

/**
 * What concerns the member. Free chores follow their own ones; while they are away, nobody asks
 * them to take one.
 */
export function getForYouItems(input: TodayImportantInput): TodayImportantItem[] {
	const all = getTodayImportantItems(input);
	const items = all.filter(
		(item) => item.isPersonal || item.kind === 'shopping' || item.kind === 'recurring',
	);
	if (input.absentMembers?.some((absence) => absence.isCurrentMember)) return items;
	const free = all
		.filter((item) => isFreeDueChore(item, input.timeZone, input.now))
		.slice(0, FREE_CHORES);
	const afterOwn = items.findLastIndex((item) => item.kind === 'chore') + 1;
	return items.toSpliced(afterOwn, 0, ...free);
}
