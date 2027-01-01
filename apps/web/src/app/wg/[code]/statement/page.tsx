'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { StageSheet } from '@/components/wg/Stage';
import { useWg } from '@/components/wg/WgContextProvider';
import { wgLoadError } from '@/core/guards/load-errors';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { MonthlyStatementDocument } from '@/features/expenses/components/statement/MonthlyStatementDocument';
import { StatementView } from '@/features/expenses/components/statement/StatementView';
import {
	monthTitle,
	statementMonths,
} from '@/features/expenses/components/statement/statement-month';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import type { Expense } from '@/features/expenses/expense-types';
import {
	buildMonthlyStatement,
	isEmptyMonth,
	monthKeyOf,
	shiftMonthKey,
} from '@/features/expenses/monthly-statement';
import { cn } from '@/shared/lib/cn';

const MONTH_PARAM = /^\d{4}-(0[1-9]|1[0-2])$/;

export default function StatementPage() {
	const { wg, members, identity } = useWg();
	const t = useTranslations('statement');
	const locale = useLocale();
	const router = useRouter();
	const searchParams = useSearchParams();
	const wgBaseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	const currentMonth = monthKeyOf(new Date(), wg.timeZone);
	const param = searchParams.get('month') ?? '';
	const { data, error, isFetching, refresh } = useCachedFetch<{
		expenses: Expense[];
		payments?: ExpensePaymentInput[];
	}>(`/api/wg/${encodeURIComponent(wg.shareCode)}/expenses`, { memberId: identity.memberId });
	const { first, initial } = useMemo(
		() => statementMonths(data?.expenses ?? [], currentMonth, wg.timeZone),
		[data, currentMonth, wg.timeZone],
	);
	const monthKey = MONTH_PARAM.test(param) && param <= currentMonth ? param : initial;
	const statement = useMemo(
		() =>
			data
				? buildMonthlyStatement(
						data.expenses,
						members,
						monthKey,
						wg.currency,
						data.payments ?? [],
						new Date(),
						wg.timeZone,
					)
				: null,
		[data, members, monthKey, wg.currency, wg.timeZone],
	);

	// Paper is light: print with light tokens even when the app runs dark.
	useEffect(() => {
		const root = document.documentElement;
		let wasDark = false;
		const before = () => {
			wasDark = root.classList.contains('dark');
			if (!wasDark) return;
			root.classList.remove('dark');
			// The browser paints the page margins in the colour scheme's own black.
			root.style.colorScheme = 'light';
		};
		const after = () => {
			if (!wasDark) return;
			root.classList.add('dark');
			root.style.colorScheme = 'dark';
		};
		window.addEventListener('beforeprint', before);
		window.addEventListener('afterprint', after);
		return () => {
			window.removeEventListener('beforeprint', before);
			window.removeEventListener('afterprint', after);
		};
	}, []);

	const monthButton = (delta: -1 | 1) => {
		const target = shiftMonthKey(monthKey, delta);
		// Before the first expense and after today there is nothing to see.
		if (target > currentMonth || (delta < 0 && monthKey <= first)) return <span />;
		const short = monthTitle(target, locale, { month: 'short' });
		return (
			<Button
				variant="ghost"
				className={cn('px-3', delta < 0 ? 'justify-self-start' : 'justify-self-end')}
				aria-label={t(delta < 0 ? 'page.previousMonth' : 'page.nextMonth', { month: short })}
				onClick={() => router.replace(`${wgBaseHref}/statement?month=${target}`, { scroll: false })}
			>
				{delta < 0 && <ChevronLeftIcon data-icon="inline-start" aria-hidden />}
				{short}
				{delta > 0 && <ChevronRightIcon data-icon="inline-end" aria-hidden />}
			</Button>
		);
	};

	// Which month it is depends on the expenses, so nothing is named before they are there.
	const nav = (
		// With very large text the month stands above its two neighbours.
		<div className="@container relative w-full">
			<div className="-mx-2 grid min-h-11 grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] items-center gap-1 @max-[16rem]:grid-cols-2">
				{monthButton(-1)}
				<h1
					aria-live="polite"
					aria-atomic="true"
					className="text-center text-body font-semibold text-balance @max-[16rem]:order-first @max-[16rem]:col-span-2"
				>
					{monthTitle(monthKey, locale)}
				</h1>
				{monthButton(1)}
			</div>
		</div>
	);

	return (
		<div className="mx-auto w-full max-w-[var(--app-frame-width)] print:max-w-none">
			{data && statement ? (
				<>
					<StatementView
						statement={statement}
						expenses={data.expenses}
						viewerId={identity.memberId}
						shareCode={wg.shareCode}
						expensesHref={`${wgBaseHref}/expenses`}
						onSettled={() => void refresh()}
						nav={nav}
					>
						{!isEmptyMonth(statement) && (
							<Button
								size="lg"
								variant="secondary"
								className="w-full"
								onClick={() => window.print()}
							>
								<DownloadIcon aria-hidden />
								{t('page.asPdf')}
							</Button>
						)}
					</StatementView>
					<MonthlyStatementDocument
						statement={statement}
						wgName={wg.name}
						shareCode={wg.shareCode}
						viewerId={identity.memberId}
						viewerName={identity.name}
					/>
				</>
			) : error ? (
				<div className="px-5 pt-1">
					<LoadErrorBanner
						message={wgLoadError(
							{ key: 'common.loadError.lead.expenses' },
							error.status,
							error.error,
						)}
						onRetry={() => void refresh()}
						busy={isFetching}
					/>
				</div>
			) : (
				<StatementSkeleton label={t('page.loading')} />
			)}
		</div>
	);
}

function StatementSkeleton({ label }: { label: string }) {
	return (
		<output aria-busy="true" aria-label={label} className="block print:hidden">
			<StageSheet>
				<div className="flex flex-col items-center gap-4">
					<Skeleton className="my-2 h-7 w-40 rounded-full" />
					<Skeleton className="h-34 w-full rounded-3xl" />
				</div>
				<span className="flex flex-col gap-2">
					{['100%', '78%', '46%'].map((width) => (
						<Skeleton key={width} className="h-18 rounded-2xl" style={{ width }} />
					))}
				</span>
			</StageSheet>
		</output>
	);
}
