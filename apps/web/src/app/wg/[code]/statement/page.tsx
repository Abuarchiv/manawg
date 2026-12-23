'use client';
import { Download } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { useWg } from '@/components/wg/WgContextProvider';
import { wgLoadError } from '@/core/guards/load-errors';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { MonthlyStatementDocument } from '@/features/expenses/components/statement/MonthlyStatementDocument';
import { StatementView } from '@/features/expenses/components/statement/StatementView';
import { monthTitle } from '@/features/expenses/components/statement/statement-month';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import type { Expense } from '@/features/expenses/expense-types';
import {
	berlinMonthKey,
	buildMonthlyStatement,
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
	const currentMonth = berlinMonthKey(new Date());
	const param = searchParams.get('month') ?? '';
	// Default is the last finished month, the one the statement e-mail points to.
	const monthKey =
		MONTH_PARAM.test(param) && param <= currentMonth ? param : shiftMonthKey(currentMonth, -1);

	const { data, error, isFetching, refresh } = useCachedFetch<{
		expenses: Expense[];
		payments?: ExpensePaymentInput[];
	}>(`/api/wg/${encodeURIComponent(wg.shareCode)}/expenses`, { memberId: identity.memberId });
	const statement = useMemo(
		() =>
			data
				? buildMonthlyStatement(data.expenses, members, monthKey, data.payments ?? [], new Date())
				: null,
		[data, members, monthKey],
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
		const short = monthTitle(target, locale, { month: 'short' });
		return (
			<Button
				variant="ghost"
				className={cn(
					'px-[12px] text-muted-foreground',
					delta < 0 ? 'justify-self-start' : 'justify-self-end',
				)}
				aria-label={t(delta < 0 ? 'page.previousMonth' : 'page.nextMonth', { month: short })}
				disabled={target > currentMonth}
				onClick={() => router.replace(`${wgBaseHref}/statement?month=${target}`, { scroll: false })}
			>
				{short}
			</Button>
		);
	};

	return (
		<div className="mx-auto flex w-full max-w-[var(--app-frame-width)] flex-col gap-5 px-5 pt-1 pb-6 print:max-w-none print:p-0">
			<div className="@container -mx-3 print:hidden">
				{/* With very large text the month stands above its two neighbours. */}
				<div className="grid grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] items-center gap-1 @max-[16rem]:grid-cols-2">
					{monthButton(-1)}
					<h1
						aria-live="polite"
						aria-atomic="true"
						className="text-center text-xl font-bold text-balance @max-[16rem]:order-first @max-[16rem]:col-span-2"
					>
						{monthTitle(monthKey, locale)}
					</h1>
					{monthButton(1)}
				</div>
			</div>
			{error && !data && (
				<LoadErrorBanner
					message={wgLoadError(
						{ key: 'common.loadError.lead.expenses' },
						error.status,
						error.error,
					)}
					onRetry={() => void refresh()}
					busy={isFetching}
					retryLabel={{ key: 'statement.page.reload' }}
				/>
			)}
			{statement ? (
				<>
					<StatementView
						statement={statement}
						viewerId={identity.memberId}
						expensesHref={`${wgBaseHref}/expenses`}
					/>
					<MonthlyStatementDocument
						statement={statement}
						wgName={wg.name}
						shareCode={wg.shareCode}
						viewerId={identity.memberId}
						viewerName={identity.name}
					/>
					<Button
						size="lg"
						variant="secondary"
						className="mt-3 w-full print:hidden"
						onClick={() => window.print()}
					>
						<Download aria-hidden />
						{t('page.asPdf')}
					</Button>
				</>
			) : (
				!error && <StatementSkeleton label={t('page.loading')} />
			)}
		</div>
	);
}

function StatementSkeleton({ label }: { label: string }) {
	return (
		<output aria-busy="true" aria-label={label} className="flex flex-col gap-6">
			<span className="mx-auto aspect-square w-full max-w-62 rounded-full border-[0.9375rem] border-secondary motion-safe:animate-pulse" />
			<span className="grid grid-cols-2 gap-x-5 gap-y-3.5">
				{['c1', 'c2', 'c3', 'c4'].map((key) => (
					<Skeleton key={key} className="h-10" />
				))}
			</span>
			{['r1', 'r2', 'r3'].map((key) => (
				<Skeleton key={key} className="h-5" />
			))}
		</output>
	);
}
