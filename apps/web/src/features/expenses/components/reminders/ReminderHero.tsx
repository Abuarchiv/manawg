'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { LEAD_CARD, LEAD_WORDS, LeadPhoto, PersonPanel } from '@/components/wg/lead-card';
import { QuietCard } from '@/components/wg/QuietCard';
import { RollingAmount } from '@/features/expenses/components/ledger/RollingAmount';
import type { ReminderReason } from '@/features/expenses/reminder-debts';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { DebtFaces, type DebtFacesProps } from './DebtFaces';

export const REMINDER_HERO_ID = 'reminder-debt';

/** Named in the sentence; the rest is counted. */
const NAMED = 2;
interface ReminderHeroProps extends DebtFacesProps {
	line: string;
	amountCents: number;
	currency: string;
	reason: ReminderReason;
	/** Its largest expense as a thing. */
	thing: Thing | undefined;
	reminded: boolean;
	/** Above the message: that it is a preview, or when the next reminder is possible. */
	caption: string | null;
	/** The words the other person gets; null when nothing can be sent. */
	text: string | null;
}

/** The debt the page's main button is about: what it is for and what the reminder will say. */
export function ReminderHero({
	face,
	badge,
	line,
	amountCents,
	currency,
	reason,
	thing,
	reminded,
	caption,
	text,
}: ReminderHeroProps) {
	const t = useTranslations('expenses-debts.reason');
	const format = useFormatter();
	const { items, kind } = reason;
	const named = items.slice(0, NAMED).map((item) => t('title', { title: item.description }));
	const rest = items.length - named.length;
	const names = format.list(rest > 0 ? [...named, t('more', { count: rest })] : named, {
		type: 'conjunction',
	});
	return (
		<section
			aria-labelledby={REMINDER_HERO_ID}
			className="flex min-w-0 flex-col duration-300 animate-in fade-in-0 slide-in-from-bottom-4"
		>
			<PersonPanel name={face} done={reminded}>
				<div className={cn(LEAD_CARD, 'justify-center gap-3')}>
					<div className={cn(LEAD_WORDS, 'flex min-w-0 flex-col gap-0.5')}>
						<h2
							id={REMINDER_HERO_ID}
							tabIndex={-1}
							className="flex max-w-full items-center gap-3 text-body leading-snug font-semibold outline-none [overflow-wrap:anywhere]"
						>
							<DebtFaces face={face} badge={badge} size={32} reminded={reminded} />
							<span className="min-w-0 flex-1">{line}</span>
						</h2>
						<p className="text-meta text-pretty text-muted-foreground [overflow-wrap:anywhere]">
							{kind === 'netted' ? t('netted') : t(kind, { names })}
						</p>
					</div>
					<RollingAmount
						cents={amountCents}
						currency={currency}
						rem={1.75}
						className={LEAD_WORDS}
					/>
					<LeadPhoto thing={thing ?? 'receipt'} />
				</div>
			</PersonPanel>
			{caption && <p className="pt-4 pb-2 text-meta font-semibold">{caption}</p>}
			{text && (
				<p
					className={cn(
						'min-w-0 self-start rounded-2xl rounded-bl-md bg-secondary px-3.5 py-2.5 text-body leading-snug text-balance transition-transform duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)] [overflow-wrap:anywhere]',
						reminded && 'motion-safe:-translate-y-0.5 motion-safe:scale-[1.01]',
					)}
				>
					{text}
				</p>
			)}
		</section>
	);
}

/** Nobody to remind: a picture and one sentence instead of the debt. */
export function ReminderNothing({
	thing,
	title,
	body,
}: {
	thing: Thing;
	title: string;
	body: string;
}) {
	return (
		<QuietCard thing={thing} title={title}>
			{body}
		</QuietCard>
	);
}
