'use client';

import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { memberGround } from '@/components/wg/MemberAvatar';
import { QuietCard } from '@/components/wg/QuietCard';
import { useWg } from '@/components/wg/WgContextProvider';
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
			<Skeleton className="h-56 rounded-[2rem]" />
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
				className="mt-3 text-[min(1.75rem,8vw)] leading-none font-cut text-balance outline-none"
			>
				{title}
			</h2>
			{body && <p className="max-w-72 text-body text-pretty text-muted-foreground">{body}</p>}
			{children && <div className="pt-2">{children}</div>}
		</div>
	);
}

/** What is open between the member and the others, as one sum on the colour of the other person. */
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
	const { identity } = useWg();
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
	const only = names.length === 1 ? names[0] : undefined;
	return (
		<div
			className="studio relative isolate flex min-h-56 flex-col overflow-hidden rounded-[2rem] p-5 [--ring:#17181a]"
			style={memberGround(only ?? identity.name)}
		>
			<h2 id={BALANCE_HEADING_ID} tabIndex={-1} className="flex w-full flex-col outline-none">
				<span className="flex max-w-full items-center text-lg font-semibold font-stretch-normal">
					<span className={cn('min-w-0 [overflow-wrap:anywhere]', only && 'hyphens-auto')}>
						{names.length > 1 && complete
							? t(headline.iOwe ? 'youOweTotal' : 'owedToYouTotal')
							: t(headline.iOwe ? 'youOwe' : 'owesYou', {
									names: format.list(names, { type: 'conjunction' }),
									count: names.length,
								})}
					</span>
				</span>{' '}
				<RollingAmount cents={headline.cents} currency={headline.currency} rem={6.5} />
			</h2>
			{children && <div className="mt-auto flex flex-wrap gap-2 pt-4">{children}</div>}
		</div>
	);
}
