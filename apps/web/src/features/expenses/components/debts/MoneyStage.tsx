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

/** Before the first answer, and when it failed. */
export function MoneyStageLoading({ label }: { label: string }) {
	return (
		<Stage className="min-h-28 pt-3">
			<output aria-label={label} aria-busy="true" className="flex flex-col gap-3">
				<Skeleton className="h-5 w-40 bg-foreground/10" />
				<Skeleton className="h-14 w-56 bg-foreground/10" />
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
	/** Buttons under the amount. */
	children?: ReactNode;
}) {
	const t = useTranslations('expenses-debts.stage');
	const format = useFormatter();
	const names = headline?.debts.map((debt) => (headline.iOwe ? debt.toName : debt.fromName)) ?? [];
	const only = names.length === 1 ? names[0] : undefined;
	return (
		<Stage className={cn('pt-3', headline ? 'min-h-28' : 'min-h-52')}>
			<ThingPhoto
				thing={headline ? 'coins' : 'piggy'}
				box={headline ? 176 : 196}
				className={cn(
					'stage-photo absolute',
					headline ? cn('-right-14', children ? 'bottom-0' : '-bottom-13') : '-right-8 -bottom-8',
				)}
			/>
			{headline ? (
				<h2 id={BALANCE_HEADING_ID} tabIndex={-1} className="relative flex flex-col outline-none">
					<span className="flex items-center gap-2.5 pr-[72px] text-lg font-semibold max-[350px]:pr-[min(2.5rem,12vw)]">
						{only && <MemberAvatar name={only} size={36} />}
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
						rem={4}
						className="w-[calc(100%-64px)]"
					/>
				</h2>
			) : (
				<div className="relative z-1 flex w-[58%] flex-col gap-1">
					<h2
						id={BALANCE_HEADING_ID}
						tabIndex={-1}
						className="text-[min(2.75rem,11vw)] leading-[1.05] font-extrabold tracking-[-0.04em] outline-none"
					>
						{t('settled')}
					</h2>
					<p className="text-body font-medium text-pretty">{t('settledDetail')}</p>
				</div>
			)}
			{children && <div className="relative mt-auto flex flex-wrap gap-2 pt-4">{children}</div>}
		</Stage>
	);
}

/** Upper edge of a paper that is torn off like a till receipt. */
export const TORN =
	'before:absolute before:inset-x-0 before:bottom-[calc(100%-1px)] before:h-[8px] before:bg-inherit before:[mask:conic-gradient(from_135deg_at_top,#0000,#000_1deg_89deg,#0000_90deg)_top/14px_100%_repeat-x]';

/** The white part of the page. */
export function TornSheet({ children }: { children: ReactNode }) {
	return (
		<div
			className={cn(
				'relative -mt-4 flex min-w-0 flex-col gap-5 bg-background px-5 pt-5 pb-4',
				TORN,
			)}
		>
			{children}
		</div>
	);
}
