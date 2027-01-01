import { dayKeyOf, nextDayStart, prevDayStart, startOfDay } from '@/core/utils/flat-day';
import { normalizeCurrency } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';

const SPARKLINE_DAYS = 14;
const MONTH_DAYS = 30;

function addCurrencyTotal(totals: CurrencyTotals, currency: string, cents: number): void {
	totals[currency] = (totals[currency] ?? 0) + cents;
}

export interface DaySpend {
	date: string;
	currency: string;
	cents: number;
}

export type CurrencyTotals = Record<string, number>;

export interface DashboardSpendSummary {
	spendByDay: DaySpend[];
	totalSpendByCurrency: CurrencyTotals;
	weekSpendByCurrency: CurrencyTotals;
	monthSpendByCurrency: CurrencyTotals;
}

function daysAgoStart(todayStart: Date, daysAgo: number, zone: string): Date {
	let day = todayStart;
	for (let i = 0; i < daysAgo; i++) day = prevDayStart(day, zone);
	return day;
}

/** The oldest day the spend widgets look at; rows before it only feed the all-time total. */
export function dashboardSpendSince(zone: string, now = new Date()): Date {
	return daysAgoStart(startOfDay(now, zone), Math.max(SPARKLINE_DAYS, MONTH_DAYS) - 1, zone);
}

/**
 * `expenses` only has to cover the days since `dashboardSpendSince(zone, now)`; `allTimeTotals`
 * (per currency) replaces summing the whole history and defaults to the rows given.
 */
export function summarizeDashboardSpend(
	expenses: ReadonlyArray<{
		amountCents: number;
		currency?: string;
		occurredAt: Date | string;
	}>,
	zone: string,
	now = new Date(),
	allTimeTotals?: ReadonlyArray<{ currency?: string; totalCents: number }>,
): DashboardSpendSummary {
	const todayStart = startOfDay(now, zone);
	const sparklineStart = daysAgoStart(todayStart, SPARKLINE_DAYS - 1, zone);
	const weekStart = daysAgoStart(todayStart, 6, zone);
	const monthStart = daysAgoStart(todayStart, MONTH_DAYS - 1, zone);
	const spendBuckets = new Map<string, CurrencyTotals>();
	let bucketDay = sparklineStart;
	for (let i = 0; i < SPARKLINE_DAYS; i++) {
		spendBuckets.set(dayKeyOf(bucketDay, zone), {});
		bucketDay = nextDayStart(bucketDay, zone);
	}
	const totalSpendByCurrency: CurrencyTotals = {};
	const weekSpendByCurrency: CurrencyTotals = {};
	const monthSpendByCurrency: CurrencyTotals = {};
	for (const total of allTimeTotals ?? []) {
		addCurrencyTotal(totalSpendByCurrency, normalizeCurrency(total.currency), total.totalCents);
	}
	for (const expense of expenses) {
		const currency = normalizeCurrency(expense.currency);
		if (!allTimeTotals) addCurrencyTotal(totalSpendByCurrency, currency, expense.amountCents);
		const occurredAt =
			expense.occurredAt instanceof Date ? expense.occurredAt : new Date(expense.occurredAt);
		if (occurredAt >= weekStart)
			addCurrencyTotal(weekSpendByCurrency, currency, expense.amountCents);
		if (occurredAt >= monthStart)
			addCurrencyTotal(monthSpendByCurrency, currency, expense.amountCents);
		const bucket = spendBuckets.get(dayKeyOf(occurredAt, zone));
		if (bucket) addCurrencyTotal(bucket, currency, expense.amountCents);
	}
	const spendByDay: DaySpend[] = Array.from(spendBuckets.entries()).flatMap(([date, totals]) => {
		const entries = Object.entries(totals).sort(([left], [right]) => left.localeCompare(right));
		return entries.length > 0
			? entries.map(([currency, cents]) => ({ date, currency, cents }))
			: [{ date, currency: DEFAULT_CURRENCY, cents: 0 }];
	});
	return {
		spendByDay,
		totalSpendByCurrency,
		weekSpendByCurrency,
		monthSpendByCurrency,
	};
}
