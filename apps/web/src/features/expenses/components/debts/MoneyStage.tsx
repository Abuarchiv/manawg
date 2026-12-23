'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { Stage } from '@/components/wg/Stage';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { RollingAmount } from '../ledger/RollingAmount';
import type { MoneyHeadline } from './money-headline';

/** Focus target once a settled debt has taken its button along. */
export const BALANCE_HEADING_ID = 'balance-heading';

/** As low as the stage of the fixed costs: the tabs between the two pages stay where they are. */
const LOW = 'min-h-21';

/** Before the first answer, and when it failed. */
export function MoneyStageLoading({ label }: { label: string }) {
	return (
		<Stage className={LOW}>
			<output aria-label={label} aria-busy="true" className="flex flex-col gap-2 pt-1">
				<Skeleton className="h-5 w-40 bg-foreground/10" />
				<Skeleton className="h-11 w-48 bg-foreground/10" />
			</output>
		</Stage>
	);
}

/** A stage with words and one large photo: nothing entered yet, or nothing could be loaded. */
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
		<Stage className="min-h-52 pt-3">
			<div
				role={failed ? 'alert' : undefined}
				className="relative z-1 flex w-[56%] flex-col items-start gap-2"
			>
				<h2
					id={BALANCE_HEADING_ID}
					tabIndex={-1}
					className="text-[min(2.5rem,10.2vw)] leading-none font-extrabold tracking-[-0.045em] outline-none"
				>
					{title}
				</h2>
				{body && <p className="text-body font-medium text-pretty">{body}</p>}
				{children && <div className="pt-2">{children}</div>}
			</div>
			<ThingPhoto
				thing={thing}
				box={236}
				className="stage-photo absolute -right-3 -bottom-10 origin-bottom-right max-[350px]:scale-85"
			/>
		</Stage>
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
		<Stage className={LOW}>
			{!headline && (
				<ThingPhoto thing="piggy" box={148} className="stage-photo absolute -right-5 -bottom-10" />
			)}
			{headline ? (
				<h2 id={BALANCE_HEADING_ID} tabIndex={-1} className="relative flex flex-col outline-none">
					<span className="flex items-center gap-2.5 pr-[72px] text-body font-semibold max-[350px]:pr-[min(2.5rem,12vw)]">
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
						rem={3.25}
						className="w-[calc(100%-64px)]"
					/>
				</h2>
			) : (
				<div className="relative z-1 flex w-[64%] flex-col gap-1.5">
					<h2
						id={BALANCE_HEADING_ID}
						tabIndex={-1}
						className="text-[min(1.75rem,8vw)] leading-none font-extrabold tracking-[-0.04em] outline-none"
					>
						{t('settled')}
					</h2>
					<p className="text-body font-medium text-pretty">{t('settledDetail')}</p>
				</div>
			)}
			{children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
		</Stage>
	);
}
