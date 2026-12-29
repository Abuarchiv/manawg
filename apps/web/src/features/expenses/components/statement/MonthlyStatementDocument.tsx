import { useLocale, useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { LogoMark } from '@/components/ui/LogoMark';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatMoney } from '@/core/utils/money';
import { formatDayMonthYear } from '@/core/utils/time';
import {
	isEmptyMonth,
	type MonthlyStatement,
	openRowsOf,
} from '@/features/expenses/monthly-statement';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { dayMonthOptions, type Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { currencyTitle, monthTitle } from './statement-month';

const LABEL = 'text-[0.75rem] text-muted-foreground';
const H2 = 'font-cut text-[1.375rem] break-after-avoid';
const MONEY = ' whitespace-nowrap';
const TH = 'py-2 font-normal';
const FACE = 20;

/** A person as a coloured face with two letters and the name beside it. */
function Person({ name, className }: { name: string; className?: string }) {
	return (
		<span className={cn('flex min-w-0 items-center gap-2', className)}>
			<MemberAvatar name={name} size={FACE} />
			<span className="truncate">{name}</span>
		</span>
	);
}

interface MonthlyStatementDocumentProps {
	statement: MonthlyStatement;
	wgName: string;
	shareCode: string;
	viewerId: string;
	viewerName: string;
}

/** First and last day of the month, formatted in `locale`. */
function periodBounds(monthKey: string, locale: Locale): { start: string; end: string } {
	const [year, month] = monthKey.split('-').map(Number);
	const first = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, 1));
	const last = new Date(Date.UTC(year ?? 0, month ?? 1, 0));
	return {
		start: dateTimeFormat(locale, { ...dayMonthOptions(locale), timeZone: 'UTC' }).format(first),
		end: dateTimeFormat(locale, { ...dayMonthOptions(locale, true), timeZone: 'UTC' }).format(last),
	};
}

/** The printed month on A4, also what "Save as PDF" gives. On screen `StatementView` shows it. */
export function MonthlyStatementDocument({
	statement,
	wgName,
	shareCode,
	viewerId,
	viewerName,
}: MonthlyStatementDocumentProps) {
	const t = useTranslations('statement');
	const locale = useLocale();
	const { monthKey, parts, transfers, settled } = statement;
	const several = parts.length > 1;
	const dayMonth = dateTimeFormat(locale, {
		...dayMonthOptions(locale),
		timeZone: statement.timeZone,
	});
	const number = `MWG-${monthKey.slice(2, 4)}${monthKey.slice(5, 7)}-${shareCode.slice(0, 3).toUpperCase()}`;
	const asOf = formatDayMonthYear(statement.asOf, statement.timeZone, locale);
	const empty = isEmptyMonth(statement);

	const settlement = transfers.length > 0 && (
		<section className="flex flex-col gap-3">
			<h2 className={H2}>{t('document.settlement')}</h2>
			<p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
				{t('document.settlementHint', { count: transfers.length })}
			</p>
			<ul className="flex flex-col border-t border-border">
				{transfers.map((transfer) => (
					<li
						key={`${transfer.fromId}-${transfer.toId}-${transfer.currency}`}
						className="flex items-center gap-3 border-b border-border py-2 text-[0.875rem]"
					>
						<span className="flex min-w-0 flex-1 items-center gap-2">
							<Person name={transfer.fromName} />
							<span className="text-muted-foreground">{t('document.transferTo')}</span>
							<Person name={transfer.toName} />
						</span>
						<span className={cn(MONEY, 'text-[0.8125rem]')}>
							{formatMoney(transfer.cents, transfer.currency, { locale })}
						</span>
					</li>
				))}
			</ul>
		</section>
	);

	return (
		// The ground around the app frame would print as a grey or black sheet: paper stays white.
		// Faces and the status dot are backgrounds, which a browser leaves out unless it is told not to.
		<article className="hidden flex-col gap-6 text-foreground [-webkit-print-color-adjust:exact] [print-color-adjust:exact] print:flex [html:has(&)]:print:[--app-backdrop:#fff]">
			<header className="flex flex-col gap-6">
				<div className="flex flex-wrap items-start justify-between gap-4">
					<span className="flex items-center gap-2">
						<LogoMark size={28} tile={false} aria-hidden />
						<span className="font-cut text-[1.125rem]">ManaWG</span>
					</span>
					<dl className="grid grid-cols-[auto_auto] items-center gap-x-3 gap-y-0.5 text-right text-[0.75rem]">
						<dt className="text-left text-muted-foreground">{t('document.statementNumber')}</dt>
						<dd className="whitespace-nowrap">{number}</dd>
						<dt className="text-left text-muted-foreground">{t('document.period')}</dt>
						<dd className="whitespace-nowrap">
							{t('document.periodRange', periodBounds(monthKey, locale))}
						</dd>
						<dt className="text-left text-muted-foreground">{t('document.preparedFor')}</dt>
						<dd className="flex max-w-44 items-center justify-end gap-2">
							<MemberAvatar name={viewerName} size={FACE} />
							<span className="truncate">{viewerName}</span>
						</dd>
					</dl>
				</div>
				<div className="flex flex-col gap-2">
					<p className="text-[0.9375rem] text-muted-foreground">
						{t('document.eyebrow', { wgName })}
					</p>
					<h1 className="font-cut text-[3.25rem] leading-none tracking-[-0.035em]">
						{monthTitle(monthKey, locale)}
					</h1>
				</div>
			</header>

			{parts.map((part, index) => {
				const money = (cents: number) => formatMoney(cents, part.currency, { locale });
				const viewerShare = part.members.find((member) => member.id === viewerId)?.shareCents ?? 0;
				return (
					<Fragment key={part.currency}>
						{several && <h2 className={cn(H2, '-mb-3')}>{currencyTitle(part.currency, locale)}</h2>}
						<dl className="grid break-inside-avoid grid-cols-4 border-t-2 border-b border-t-foreground border-b-border">
							{[
								[t('document.total'), money(part.totalCents)],
								[t('document.expenses'), String(part.items.length)],
								[t('document.yourShare'), money(viewerShare)],
							].map(([label, value], index) => (
								<div
									key={label}
									className={cn(
										'flex flex-col gap-1 py-3',
										index === 0 ? 'pr-3' : 'border-l border-border pl-3',
										index === 2 && 'pr-3',
									)}
								>
									<dt className="text-[0.75rem] text-muted-foreground">{label}</dt>
									<dd className={cn(MONEY, 'font-cut text-[1.375rem]')}>{value}</dd>
								</div>
							))}
							{index === 0 && (
								<div className="flex flex-col gap-1 border-l border-border py-3 pl-3">
									<dt className="text-[0.75rem] text-muted-foreground">{t('document.status')}</dt>
									<dd
										className={cn(
											'flex items-center gap-2 text-[0.9375rem] font-semibold',
											empty
												? 'text-muted-foreground'
												: settled
													? 'text-settled'
													: 'text-destructive-text',
										)}
									>
										<span aria-hidden className="size-2 rounded-full bg-current" />
										{empty
											? t('document.statusEmpty')
											: settled
												? t('document.statusSettled')
												: t('document.statusOpen')}
									</dd>
								</div>
							)}
						</dl>

						<section className="flex flex-col gap-3">
							<div className="flex items-baseline justify-between gap-3 break-after-avoid">
								<h2 className={H2}>{t('document.balances')}</h2>
								<span className="text-[0.75rem] text-muted-foreground">
									{t('document.splitBetween', { count: part.members.length })}
								</span>
							</div>
							<p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
								{t('document.balancesHint', { month: monthTitle(monthKey, locale), date: asOf })}
							</p>
							<table className="w-full border-collapse text-[0.875rem]">
								<thead>
									<tr className={cn(LABEL, 'border-b border-foreground')}>
										<th scope="col" className={cn(TH, 'w-full min-w-16 max-w-0 text-left')}>
											{t('document.person')}
										</th>
										<th scope="col" className={cn(TH, 'pl-3 text-right')}>
											{t('document.paid')}
										</th>
										<th scope="col" className={cn(TH, 'pl-3 text-right')}>
											{t('document.share')}
										</th>
										<th scope="col" className={cn(TH, 'pl-3 text-right')}>
											{t('document.balance')}
										</th>
									</tr>
								</thead>
								<tbody>
									{part.members.map((member) => {
										const openRows = openRowsOf(statement, part, member.id);
										return (
											<tr key={member.id} className="border-b border-border align-top">
												<th scope="row" className="min-w-16 max-w-0 py-2 text-left font-normal">
													<span className="flex min-w-0 items-center gap-2">
														<MemberAvatar name={member.name} size={FACE} />
														<span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
															<span className="max-w-full truncate" title={member.name}>
																{member.name}
															</span>
															{member.id === viewerId && (
																<span className="text-[0.75rem] font-normal text-muted-foreground">
																	{t('document.you')}
																</span>
															)}
														</span>
													</span>
												</th>
												<td className={cn(MONEY, 'py-2 pl-3 text-right text-[0.8125rem]')}>
													{money(member.paidCents)}
												</td>
												<td
													className={cn(
														MONEY,
														'py-2 pl-3 text-right text-[0.8125rem] text-muted-foreground',
													)}
												>
													{money(member.shareCents)}
												</td>
												<td className="py-2 pl-3 text-right text-[0.8125rem]">
													{openRows.length === 0 ? (
														<span className="text-muted-foreground">
															{t('document.balanceSettled')}
														</span>
													) : (
														<ul className="flex flex-col items-end">
															{openRows.map((row) => (
																<li
																	key={row.currency}
																	className={cn(
																		MONEY,
																		row.cents > 0 ? 'text-settled' : 'text-destructive-text',
																	)}
																>
																	{formatMoney(row.cents, row.currency, {
																		signed: true,
																		locale,
																	}).replace('-', '−')}
																</li>
															))}
														</ul>
													)}
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</section>

						{!several && settlement}
						{!empty && (
							<section className="flex flex-col gap-3">
								<h2 className={H2}>{t('document.categories')}</h2>
								<ul className="flex flex-col border-t border-border">
									{part.categories.map((entry) => (
										<li
											key={entry.category}
											className="flex items-center gap-3 border-b border-border py-2 text-[0.875rem]"
										>
											<span className="min-w-0 flex-1">
												{t(`document.category.${entry.category}`)}
											</span>
											<span className={cn(MONEY, 'text-[0.8125rem]')}>{money(entry.cents)}</span>
											<span
												className={cn(
													MONEY,
													'w-10 text-right text-[0.75rem] text-muted-foreground',
												)}
											>
												{t('document.categoryShare', { share: entry.share })}
											</span>
										</li>
									))}
								</ul>
							</section>
						)}

						{!empty && (
							<section className="flex flex-col gap-3">
								<div className="flex items-baseline justify-between gap-3 break-after-avoid">
									<h2 className={H2}>{t('document.allExpenses')}</h2>
									<span className="text-[0.75rem] text-muted-foreground">
										{t('document.entriesByDate', { count: part.items.length })}
									</span>
								</div>
								<table className="w-full border-collapse text-[0.8125rem]">
									<thead>
										<tr className={cn(LABEL, 'border-b border-foreground')}>
											<th scope="col" className={cn(TH, 'w-16 text-left')}>
												{t('document.date')}
											</th>
											<th scope="col" className={cn(TH, 'pl-3 text-left')}>
												{t('document.description')}
											</th>
											<th scope="col" className={cn(TH, 'pl-3 text-left')}>
												{t('document.from')}
											</th>
											<th scope="col" className={cn(TH, 'pl-3 text-right')}>
												{t('document.amount')}
											</th>
										</tr>
									</thead>
									<tbody>
										{part.items.map((item) => (
											<tr
												key={item.id}
												className="break-inside-avoid border-b border-border/60 align-top last:border-b-0"
											>
												<td className="py-2 text-[0.75rem] whitespace-nowrap text-muted-foreground">
													{dayMonth.format(new Date(item.occurredAt))}
												</td>
												<td className="py-2 pl-3 break-words">{item.description}</td>
												<td className="py-2 pl-3">
													{item.payerName ? (
														<Person name={item.payerName} className="max-w-[8.5rem]" />
													) : (
														<span className="text-muted-foreground">
															{t('document.formerMember')}
														</span>
													)}
												</td>
												<td className={cn(MONEY, 'py-2 pl-3 text-right text-[0.75rem]')}>
													{money(item.amountCents)}
												</td>
											</tr>
										))}
									</tbody>
									{/* A footer group would repeat on every printed page. */}
									<tfoot className="table-row-group">
										<tr className="border-t border-foreground font-semibold">
											<th scope="row" colSpan={3} className="py-3 text-left">
												{t('document.sum')}
											</th>
											<td className={cn(MONEY, 'py-3 pl-3 text-right text-[0.8125rem]')}>
												{money(part.totalCents)}
											</td>
										</tr>
									</tfoot>
								</table>
							</section>
						)}
					</Fragment>
				);
			})}

			{several && settlement}

			<footer className="grid grid-cols-2 gap-10 border-t border-border pt-5 text-[0.75rem] leading-relaxed text-muted-foreground">
				<div className="flex flex-col gap-1">
					<p className={cn(LABEL, 'font-semibold text-foreground')}>
						{t('document.howWeCalculate')}
					</p>
					<p>{t('document.howWeCalculateBody')}</p>
				</div>
				<div className="flex flex-col gap-1">
					<p className={cn(LABEL, 'font-semibold text-foreground')}>{t('document.note')}</p>
					<p>{t('document.noteBody')}</p>
				</div>
			</footer>
		</article>
	);
}
