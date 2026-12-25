'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { PersonPanel } from '@/components/wg/lead-card';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { QuietCard } from '@/components/wg/QuietCard';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { RollingAmount } from '../ledger/RollingAmount';
import type { MoneyHeadline } from './money-headline';

/** Focus target once a settled debt has taken its button along. */
export const BALANCE_HEADING_ID = 'balance-heading';

/** Before the first answer, and when it failed. */
export function MoneyStageLoading({ label }: { label: string }) {
	return (
		<output aria-label={label} aria-busy="true">
			<Skeleton className="h-34 rounded-3xl" />
		</output>
	);
}

/** Words and one large photo: nothing entered yet, or nothing could be loaded. */
export function MoneyStageMessage({
	title,
	body,
	thing = 'tote',
	failed = false,
	children,
}: {
	title: string;
	body?: string;
	thing?: Thing;
	/** Read out at once: the page has nothing else to say. */
	failed?: boolean;
	/** The one thing to do about it. */
	children?: ReactNode;
}) {
	if (!failed) {
		return (
			<QuietCard id={BALANCE_HEADING_ID} thing={thing} title={title} action={children}>
				{body}
			</QuietCard>
		);
	}
	return (
		<div role="alert" className="flex flex-col items-center gap-2 pt-4 pb-2 text-center">
			<ThingPhoto thing={thing} box={168} className="stage-photo" />
			<h2
				id={BALANCE_HEADING_ID}
				tabIndex={-1}
				className="mt-3 text-[min(1.5rem,8vw)] leading-tight font-cut text-balance outline-none"
			>
				{title}
			</h2>
			{body && <p className="max-w-72 text-body text-pretty text-muted-foreground">{body}</p>}
			{children && <div className="pt-2">{children}</div>}
		</div>
	);
}

/** What is open between the member and the others, as one sum with the button to settle it. */
export function MoneyStage({
	headline,
	complete,
	children,
}: {
	headline: MoneyHeadline | null;
	/** The sum covers every open debt of the member; other currencies would be missing in it. */
	complete: boolean;
	/** What can be done about it. */
	children?: ReactNode;
}) {
	const t = useTranslations('expenses-debts.stage');
	const format = useFormatter();
	if (!headline) {
		return (
			<QuietCard
				id={BALANCE_HEADING_ID}
				thing="piggy"
				title={t('settled')}
				action={children && <div className="flex flex-wrap gap-2">{children}</div>}
			>
				{t('settledDetail')}
			</QuietCard>
		);
	}
	const names = headline.debts.map((debt) => (headline.iOwe ? debt.toName : debt.fromName));
	return (
		<PersonPanel
			name={names.length === 1 ? (names[0] ?? null) : null}
			className="flex flex-col gap-4 py-5"
		>
			<h2
				id={BALANCE_HEADING_ID}
				tabIndex={-1}
				className="flex w-full flex-col gap-0.5 outline-none"
			>
				<span className="flex max-w-full items-center gap-2 text-body font-medium tracking-normal">
					<span className="flex shrink-0 -space-x-1.5">
						{names.slice(0, 3).map((name) => (
							<MemberAvatar key={name} name={name} size={32} />
						))}
					</span>
					<span
						className={cn('min-w-0 [overflow-wrap:anywhere]', names.length === 1 && 'hyphens-auto')}
					>
						{names.length > 1 && complete
							? t(headline.iOwe ? 'youOweTotal' : 'owedToYouTotal')
							: t(headline.iOwe ? 'youOwe' : 'owesYou', {
									names: format.list(names, { type: 'conjunction' }),
									count: names.length,
								})}
					</span>
				</span>{' '}
				<RollingAmount cents={headline.cents} currency={headline.currency} rem={3.25} />
			</h2>
			{children && <div className="flex flex-wrap gap-2">{children}</div>}
		</PersonPanel>
	);
}
