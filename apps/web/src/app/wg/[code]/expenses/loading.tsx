import { useTranslations } from 'next-intl';
import { StageSheet } from '@/components/wg/Stage';
import { SubNav } from '@/components/wg/SubNav';
import { MoneyStageLoading } from '@/features/expenses/components/debts/MoneyStage';
import { LedgerSkeleton } from '@/features/expenses/components/ledger/LedgerSkeleton';

export default function Loading() {
	const t = useTranslations('expenses.page');
	return (
		<div className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col">
			<StageSheet className="gap-5">
				<SubNav />
				<MoneyStageLoading label={t('loading')} />
				<LedgerSkeleton />
			</StageSheet>
		</div>
	);
}
