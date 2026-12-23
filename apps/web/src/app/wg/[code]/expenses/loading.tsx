import { useTranslations } from 'next-intl';
import { SubNav } from '@/components/wg/SubNav';
import { MoneyStageLoading, TornSheet } from '@/features/expenses/components/debts/MoneyStage';
import { LedgerSkeleton } from '@/features/expenses/components/ledger/LedgerSkeleton';

export default function Loading() {
	const t = useTranslations('expenses.page');
	return (
		<div className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col">
			<MoneyStageLoading label={t('loading')} />
			<TornSheet>
				<SubNav />
				<LedgerSkeleton />
			</TornSheet>
		</div>
	);
}
