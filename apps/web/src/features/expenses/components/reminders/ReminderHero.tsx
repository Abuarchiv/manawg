'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import { MONEY_GROUND } from '@/features/expenses/components/ledger/expense-picture';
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
			className={cn(
				'@container relative isolate flex min-w-0 flex-col overflow-hidden rounded-3xl p-4 duration-300 animate-in fade-in-0 slide-in-from-bottom-4',
				MONEY_GROUND,
			)}
		>
			<div aria-hidden className="relative isolate flex min-h-[72px]">
				<DebtFaces face={face} badge={badge} size={52} reminded={reminded} />
				{thing && (
					<ThingPhoto
						thing={thing}
						box={116}
						className="thing-shadow motion-safe:animate-story-thing absolute -top-2 -right-2 @max-[13rem]:hidden"
					/>
				)}
			</div>
			<h2
				id={REMINDER_HERO_ID}
				tabIndex={-1}
				className="max-w-full text-body leading-snug font-semibold outline-none [overflow-wrap:anywhere]"
			>
				{line}
			</h2>
			<RollingAmount cents={amountCents} currency={currency} rem={2.75} />
			<p className="text-meta font-medium text-pretty [overflow-wrap:anywhere]">
				{kind === 'netted' ? t('netted') : t(kind, { names })}
			</p>
			{caption && <p className="pt-3 pb-1.5 text-meta font-semibold">{caption}</p>}
			{text && (
				<p
					className={cn(
						'min-w-0 self-start rounded-[1.375rem] rounded-bl-md bg-card px-3.5 py-2.5 text-body leading-snug text-balance text-card-foreground shadow-[0_8px_24px_rgb(0_0_0/0.12)] transition-transform duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)] [overflow-wrap:anywhere]',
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
		<section className="flex flex-col items-center gap-1 pt-6 text-center">
			<ThingPhoto thing={thing} box={176} className="thing-shadow mb-4" />
			<h2 className="text-balance">{title}</h2>
			<p className="max-w-72 text-body text-pretty text-muted-foreground">{body}</p>
		</section>
	);
}
