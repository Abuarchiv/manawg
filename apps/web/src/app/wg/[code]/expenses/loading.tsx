import { useTranslations } from 'next-intl';
import { StageSheet } from '@/components/wg/Stage';
import { SubNav } from '@/components/wg/SubNav';
import { MoneyStageLoading } from '@/features/expenses/components/debts/MoneyStage';
import { LedgerSkeleton } from '@/features/expenses/components/ledger/LedgerSkeleton';

export default function Loading() {
	const t = useTranslations('expenses.page');
	return (
		<div className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col">
			<MoneyStageLoading label={t('loading')} />
			<StageSheet className="gap-4">
				<SubNav />
				<LedgerSkeleton />
			</StageSheet>
		</div>
	);
}
