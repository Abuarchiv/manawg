import type { Ref } from 'react';
import { LEAD_CARD, LEAD_WORDS, LeadPhoto, PersonPanel } from '@/components/wg/lead-card';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { wordBreaks } from './expense-picture';
import { hideBrokenPhoto } from './photo-place';
import { RollingAmount } from './RollingAmount';

/** What was paid, how much and one fact: the top of the sheet of an expense or a fixed cost. */
export function ExpensePoster({
	payer,
	thing,
	title,
	cents,
	currency,
	fact,
	ref,
}: {
	/** Whose colour it has. */
	payer: string;
	thing: Thing;
	title: string;
	cents: number;
	currency: string | undefined;
	fact: string;
	ref?: Ref<HTMLDivElement>;
}) {
	return (
		<PersonPanel name={payer} className="shrink-0">
			<div
				ref={ref}
				onErrorCapture={hideBrokenPhoto}
				className={cn(LEAD_CARD, 'justify-center gap-3')}
			>
				<div className={cn(LEAD_WORDS, 'flex min-w-0 flex-col gap-0.5')}>
					<p className={cn('text-body font-semibold [overflow-wrap:anywhere]', wordBreaks(title))}>
						{title}
					</p>
					<p className="text-meta text-muted-foreground">{fact}</p>
				</div>
				<LeadPhoto thing={thing} />
				<RollingAmount cents={cents} currency={currency} rem={1.75} className={LEAD_WORDS} />
			</div>
		</PersonPanel>
	);
}
