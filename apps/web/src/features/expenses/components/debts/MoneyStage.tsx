'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { RollingAmount } from '../ledger/RollingAmount';
import type { MoneyHeadline } from './money-headline';

/** Focus target once a settled debt has taken its button along. */
export const BALANCE_HEADING_ID = 'balance-heading';

/** Before the first answer, and when it failed. */
export function MoneyStageLoading({ label }: { label: string }) {
	return (
		<output
			aria-label={label}
			aria-busy="true"
			className="flex flex-col items-center gap-3 pt-5 pb-3"
		>
			<Skeleton className="h-5 w-40" />
			<Skeleton className="h-14 w-56" />
			<Skeleton className="mt-1 h-11 w-36 rounded-full" />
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
	return (
		<div
			role={failed ? 'alert' : undefined}
			className="flex flex-col items-center gap-2 pt-4 pb-2 text-center"
		>
			<ThingPhoto thing={thing} box={168} className="stage-photo" />
			<h2
				id={BALANCE_HEADING_ID}
				tabIndex={-1}
				className="mt-3 text-[min(1.75rem,8vw)] leading-none font-cut text-balance outline-none"
			>
				{title}
			</h2>
			{body && <p className="max-w-72 text-body text-pretty text-muted-foreground">{body}</p>}
			{children && <div className="pt-2">{children}</div>}
		</div>
	);
}

/** What is open between the member and the others, as one sum. */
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
	const names = headline?.debts.map((debt) => (headline.iOwe ? debt.toName : debt.fromName)) ?? [];
	const only = names.length === 1 ? names[0] : undefined;
	return (
		<div className="flex flex-col items-center pt-4 pb-3 text-center">
			{headline ? (
				<h2
					id={BALANCE_HEADING_ID}
					tabIndex={-1}
					className="flex w-full flex-col items-center outline-none"
				>
					<span className="flex max-w-full items-center gap-2 text-body font-medium font-stretch-normal">
						{only && <MemberAvatar name={only} size={24} />}
						<span className={cn('min-w-0 [overflow-wrap:anywhere]', only && 'hyphens-auto')}>
							{names.length > 1 && complete
								? t(headline.iOwe ? 'youOweTotal' : 'owedToYouTotal')
								: t(headline.iOwe ? 'youOwe' : 'owesYou', {
										names: format.list(names, { type: 'conjunction' }),
										count: names.length,
									})}
						</span>
					</span>{' '}
					<RollingAmount
						cents={headline.cents}
						currency={headline.currency}
						rem={6}
						className="justify-center"
					/>
				</h2>
			) : (
				<>
					<ThingPhoto thing="piggy" box={132} className="stage-photo" />
					<h2
						id={BALANCE_HEADING_ID}
						tabIndex={-1}
						className="mt-3 text-[min(1.75rem,8vw)] leading-none font-cut outline-none"
					>
						{t('settled')}
					</h2>
					<p className="mt-1.5 text-body text-pretty text-muted-foreground">{t('settledDetail')}</p>
				</>
			)}
			{children && <div className="mt-3 flex flex-wrap justify-center gap-2">{children}</div>}
		</div>
	);
}
