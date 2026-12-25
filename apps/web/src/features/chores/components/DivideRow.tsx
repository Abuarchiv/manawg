import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';

/** One quiet line while every chore lies with the same person; gone once they are divided. */
export function DivideRow({ divide }: { divide: ChoresPageState['divide'] }) {
	const t = useTranslations('chores.divide');
	const { holder, count, busy } = divide;
	if (!holder) return null;
	return (
		<div className="flex min-w-0 items-center justify-between gap-3">
			<p className="min-w-0 text-meta text-balance text-muted-foreground [overflow-wrap:anywhere]">
				{t('all', { count, name: holder.name, who: holder.isSelf ? 'self' : 'other' })}
			</p>
			<Button
				type="button"
				variant="secondary"
				size="sm"
				className="shrink-0"
				disabled={busy}
				onClick={() => void divide.submit()}
			>
				{t('action')}
			</Button>
		</div>
	);
}
