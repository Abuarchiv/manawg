import { serverT } from '@/core/i18n/server-t';
import { APP_ORIGIN, type MailBlock, renderBrandMail } from '@/core/mail/brand-mail';
import { formatEuroCents, normalizeCurrency } from '@/core/utils/money';
import { formatDayMonthYear } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { DEFAULT_LOCALE, type Locale } from '@/shared/i18n/locale';
import type { MonthlyStatement } from './monthly-statement';

type MailT = ReturnType<typeof serverT<'mail'>>;

export interface StatementMailInput {
	wgName: string;
	shareCode: string;
	statement: MonthlyStatement;
	memberId: string;
	unsubscribeUrl: string;
	/** The recipient's language; German when absent. */
	locale?: Locale | undefined;
	/** The statement travels as a PDF attachment; true when absent. */
	withPdf?: boolean;
}

export interface StatementMail {
	subject: string;
	preheader: string;
	html: string;
	text: string;
}

type StatusKind = 'settled' | 'owed' | 'owes';

/** One currency the recipient has an open balance in, with the transfers that involve them. */
interface BalanceBlock {
	kind: 'owed' | 'owes';
	currency: string;
	cents: number;
	/** Who they pay or who pays them. */
	transfers: Array<{ name: string; cents: number }>;
}

interface StatementView {
	monthName: string;
	monthLabel: string;
	participants: number;
	expenseCount: number;
	shareCents: number;
	asOf: string;
	/** Empty when the recipient has nothing open in any currency. */
	balances: BalanceBlock[];
}

function segmentLabel(t: MailT, kind: StatusKind): string {
	if (kind === 'settled') return t('statement.segmentSettled');
	return kind === 'owed' ? t('statement.segmentOwed') : t('statement.segmentOwes');
}

function monthParts(monthKey: string, locale: Locale): { monthName: string; year: string } {
	const [year = '', month = '1'] = monthKey.split('-');
	const monthName = dateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(
		new Date(Date.UTC(Number(year), Number(month) - 1, 1)),
	);
	return { monthName, year };
}

function buildView(input: StatementMailInput, locale: Locale): StatementView {
	const { statement, memberId } = input;
	const { monthName, year } = monthParts(statement.monthKey, locale);
	const row = statement.members.find((member) => member.id === memberId);
	const balances = statement.open
		.filter((open) => open.memberId === memberId)
		.map((open): BalanceBlock => {
			const kind = open.cents > 0 ? 'owed' : 'owes';
			const transfers: BalanceBlock['transfers'] = [];
			for (const transfer of statement.transfers) {
				if (normalizeCurrency(transfer.currency ?? 'EUR') !== open.currency) continue;
				if (kind === 'owes' && transfer.fromId === memberId) {
					transfers.push({ name: transfer.toName, cents: transfer.cents });
				}
				if (kind === 'owed' && transfer.toId === memberId) {
					transfers.push({ name: transfer.fromName, cents: transfer.cents });
				}
			}
			return { kind, currency: open.currency, cents: Math.abs(open.cents), transfers };
		});
	return {
		monthName,
		monthLabel: `${monthName} ${year}`,
		participants: statement.members.filter((m) => m.paidCents > 0 || m.shareCents > 0).length,
		expenseCount: statement.items.length,
		shareCents: row?.shareCents ?? 0,
		asOf: formatDayMonthYear(statement.asOf, locale),
		balances,
	};
}

/** The rows of the status block: one per open currency, or a single settled row. */
function statusEntries(
	view: StatementView,
	locale: Locale,
): Array<{
	kind: StatusKind;
	amount: string;
	transfers: BalanceBlock['transfers'];
	currency: string;
}> {
	if (view.balances.length === 0) {
		return [
			{
				kind: 'settled',
				amount: formatEuroCents(0, 'EUR', { locale }),
				transfers: [],
				currency: 'EUR',
			},
		];
	}
	return view.balances.map((balance) => ({
		kind: balance.kind,
		amount: formatEuroCents(balance.cents, balance.currency, {
			signed: balance.kind === 'owed',
			locale,
		}),
		transfers: balance.transfers,
		currency: balance.currency,
	}));
}

function preheader(view: StatementView, t: MailT, locale: Locale): string {
	const [only] = view.balances;
	const status = view.balances.length > 1 ? 'multiple' : (only?.kind ?? 'settled');
	return t('statement.preheader', {
		people: view.participants,
		expenses: view.expenseCount,
		status: status === 'owes' ? 'other' : status,
		amount: only ? formatEuroCents(only.cents, only.currency, { locale }) : '',
	});
}

function transferLines(
	entry: ReturnType<typeof statusEntries>[number],
	t: MailT,
	locale: Locale,
): Array<{ name: string; label: string; amount: string }> {
	return entry.transfers.map((transfer) => ({
		name: transfer.name,
		label: t(entry.kind === 'owed' ? 'statement.transferFrom' : 'statement.transferTo', {
			name: transfer.name,
		}),
		amount: formatEuroCents(transfer.cents, entry.currency, { locale }),
	}));
}

function plainText(
	input: StatementMailInput,
	view: StatementView,
	links: Links,
	t: MailT,
	locale: Locale,
): string {
	const money = (cents: number) => formatEuroCents(cents, 'EUR', { locale });
	const lines = [
		`${input.wgName} · ${view.monthLabel}`,
		'',
		t('statement.title', { month: view.monthName }),
		'',
		`${t('statement.total')}: ${money(input.statement.totalCents)}`,
		`${t('statement.expenses')}: ${view.expenseCount}`,
		`${t('statement.share')}: ${money(view.shareCents)}`,
		'',
		t('statement.openAsOf', { date: view.asOf }),
		...statusEntries(view, locale).flatMap((entry) => [
			`${segmentLabel(t, entry.kind)}: ${entry.amount}`,
			...transferLines(entry, t, locale).map((line) => `  ${line.label} ${line.amount}`),
		]),
		'',
		...(input.withPdf === false ? [] : [t('statement.attached')]),
		`${t('statement.viewStatement')}: ${links.statement}`,
		'',
		t('statement.cadence'),
		`${t('shell.changeSettings')}: ${links.settings}`,
		`${t('shell.unsubscribe')}: ${links.unsubscribe}`,
	];
	return lines.join('\n');
}

interface Links {
	statement: string;
	settings: string;
	unsubscribe: string;
}

function mailBlocks(
	input: StatementMailInput,
	view: StatementView,
	t: MailT,
	locale: Locale,
): MailBlock[] {
	const money = (cents: number) => formatEuroCents(cents, 'EUR', { locale });
	const order = input.statement.members.map((member) => member.name);
	const blocks: MailBlock[] = [
		{
			kind: 'rows',
			rows: [
				{ label: t('statement.share'), value: money(view.shareCents), strong: true },
				{ label: t('statement.total'), value: money(input.statement.totalCents) },
				{ label: t('statement.expenses'), value: String(view.expenseCount) },
			],
		},
		{ kind: 'paragraph', text: t('statement.openAsOf', { date: view.asOf }) },
	];
	for (const entry of statusEntries(view, locale)) {
		blocks.push({
			kind: 'amount',
			label: segmentLabel(t, entry.kind),
			value: entry.amount,
			tone: entry.kind === 'owes' ? 'owes' : 'settled',
		});
		const transfers = transferLines(entry, t, locale);
		if (transfers.length > 0) {
			blocks.push({
				kind: 'rows',
				rows: transfers.map((line) => ({
					label: line.label,
					value: line.amount,
					face: { name: line.name, order },
				})),
			});
		}
	}
	if (input.withPdf !== false) blocks.push({ kind: 'paragraph', text: t('statement.attached') });
	return blocks;
}

/** Renders one member's statement mail: subject, inbox preview, HTML and plain text. */
export function renderStatementMail(input: StatementMailInput): StatementMail {
	const locale = input.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const view = buildView(input, locale);
	const wgBase = `${APP_ORIGIN}/wg/${encodeURIComponent(input.shareCode)}`;
	const links: Links = {
		statement: `${wgBase}/statement?month=${input.statement.monthKey}`,
		settings: `${wgBase}/settings#notifications`,
		unsubscribe: input.unsubscribeUrl,
	};
	const { monthName } = view;
	const mail = renderBrandMail({
		locale,
		subject: t('statement.subject', { month: monthName }),
		preheader: preheader(view, t, locale),
		eyebrow: input.wgName,
		headLabel: view.monthLabel,
		title: t('statement.title', { month: monthName }),
		blocks: mailBlocks(input, view, t, locale),
		button: { label: t('statement.viewStatement'), url: links.statement },
		footerNote: t('statement.cadence'),
		footerLinks: [
			{ label: t('shell.changeSettings'), url: links.settings },
			{ label: t('shell.unsubscribe'), url: links.unsubscribe },
		],
	});
	return { ...mail, text: plainText(input, view, links, t, locale) };
}
