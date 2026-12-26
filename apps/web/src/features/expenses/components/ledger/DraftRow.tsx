import { useLocale, useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { formatEuroCents } from '@/core/utils/money';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { cn } from '@/shared/lib/cn';
import { LEDGER_ROW } from './ExpenseRow';
import { expensePicture, wordBreaks } from './expense-picture';

/** An expense begun earlier, above those already entered: a tap goes on with it. */
export function DraftRow({
	description,
	category,
	amountText,
	currency,
	onOpen,
}: {
	description: string;
	category: ExpenseCategory;
	amountText: string;
	currency: string;
	onOpen: () => void;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses.history');
	const euros = parseEuroAmount(amountText, locale);
	const picture = expensePicture(description, category, locale);
	return (
		<div className="-mx-5">
			<button
				type="button"
				tabIndex={0}
				aria-haspopup="dialog"
				onClick={onOpen}
				className={LEDGER_ROW}
			>
				<span className="flex size-[56px] shrink-0 items-center justify-center rounded-2xl border-2 border-dashed border-input">
					<ThingPhoto key={picture} thing={picture} box={42} />
				</span>
				<span className="flex min-w-0 flex-1 flex-col gap-0.5">
					<span className="flex flex-wrap items-baseline gap-x-3">
						<span
							className={cn(
								'line-clamp-2 min-w-[min(100%,5rem)] flex-1 text-body font-semibold [overflow-wrap:anywhere]',
								wordBreaks(description),
							)}
						>
							{description.trim() || t('draftUntitled')}
						</span>
						{euros !== null && (
							<span className="ml-auto text-body font-semibold whitespace-nowrap">
								{formatEuroCents(eurosToCents(euros), currency, { locale })}
							</span>
						)}
					</span>
					<span className="text-meta text-muted-foreground">{t('draft')}</span>
				</span>
			</button>
		</div>
	);
}
