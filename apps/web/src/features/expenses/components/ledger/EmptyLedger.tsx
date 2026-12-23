import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ImportIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { CARD_PICTURE } from '@/components/wg/ThingCard';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import { cn } from '@/shared/lib/cn';
import { CATEGORY_THINGS } from './expense-picture';
import { hideBrokenPhoto } from './photo-place';

const HEADING_ID = 'first-expense-heading';

/** What can be done while nothing is entered: the first expense, or the list from another app. */
export function EmptyLedger({
	importHref,
	draft,
	onAdd,
}: {
	importHref: string;
	/** An expense begun earlier. */
	draft: ReactNode;
	/** Opens the form, on a tapped picture with its category already chosen. */
	onAdd: (category?: ExpenseCategory) => void;
}) {
	const t = useTranslations('expenses.history');
	const tCategories = useTranslations('expenses.categories');
	return (
		<section
			aria-label={t('regionAria')}
			className="flex flex-col gap-3"
			onErrorCapture={hideBrokenPhoto}
		>
			{draft}
			<h2 id={HEADING_ID}>{t('emptyPick')}</h2>
			<ul
				aria-labelledby={HEADING_ID}
				className="mb-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.5rem),1fr))] gap-x-2 gap-y-3"
			>
				{EXPENSE_CATEGORIES.map((category) => (
					<li key={category} className="flex">
						<button
							type="button"
							onClick={() => onAdd(category)}
							className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-2xl text-left text-sm leading-tight font-semibold hyphens-auto outline-none [-webkit-hyphenate-limit-before:5] [hyphenate-limit-chars:auto_5] [overflow-wrap:anywhere] focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.96]"
						>
							<span className={cn(CARD_PICTURE, 'flex items-center justify-center bg-secondary')}>
								<ThingPhoto thing={CATEGORY_THINGS[category]} box={80} />
							</span>
							{tCategories(category)}
						</button>
					</li>
				))}
			</ul>
			<Button size="lg" onClick={() => onAdd()}>
				{t('addFirst')}
			</Button>
			<Button
				size="lg"
				variant="secondary"
				render={<Link href={importHref} />}
				nativeButton={false}
			>
				<ImportIcon data-icon="inline-start" aria-hidden />
				{t('import')}
			</Button>
			<div className="pt-3">
				<SoloInviteRow centered />
			</div>
		</section>
	);
}
