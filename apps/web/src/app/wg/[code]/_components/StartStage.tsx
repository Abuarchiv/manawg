'use client';

import { Check, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { useText } from '@/components/wg/use-text';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import { getChoreStatus } from '@/features/chores/chore-status';
import {
	ChoreCompleteDialog,
	completeTriggerLabel,
} from '@/features/chores/components/ChoreCompleteDialog';
import { cn } from '@/shared/lib/cn';
import { choreThing } from '@/shared/things';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { DoneMoment } from './DoneMoment';

/** The longest word decides the size, so a chore's name never breaks inside a word. */
function titleSize(title: string): string {
	const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length));
	if (longest <= 9) return 'text-4xl';
	return longest <= 12 ? 'text-[2rem] leading-[2.125rem]' : 'text-2xl hyphens-auto';
}

/** Top of the start page: the member's next chore with its photo, done with one tap. */
export function StartStage({
	chore,
	loaded,
	failed,
	completion,
}: {
	chore: TodayImportantItem | undefined;
	loaded: boolean;
	failed: boolean;
	completion: HomeChoreCompletion;
}) {
	const t = useTranslations('home.stage');
	const text = useText();

	if (!loaded) {
		return (
			<Stage className="min-h-56 gap-3 pt-3">
				{failed ? (
					<p className="max-w-[16rem] text-2xl font-bold text-balance">{t('failed')}</p>
				) : (
					<output aria-label={t('loading')} className="flex flex-col gap-3">
						<Skeleton className="h-5 w-32 bg-foreground/10" />
						<Skeleton className="h-10 w-40 bg-foreground/10" />
						<Skeleton className="h-10 w-28 bg-foreground/10" />
					</output>
				)}
			</Stage>
		);
	}

	if (completion.done) return <DoneMoment done={completion.done} />;

	if (!chore) {
		return (
			<Stage className="min-h-56 pt-3">
				<div className="flex w-[56%] flex-col gap-2">
					<p className="text-4xl font-extrabold text-balance">{t('allDone')}</p>
					<p className="text-body font-medium text-pretty">{t('allDoneDetail')}</p>
				</div>
				<ThingPhoto
					thing="sofa"
					box={208}
					className="stage-photo absolute right-[-1.5rem] bottom-0"
				/>
			</Stage>
		);
	}

	const title = text(chore.title);
	const action = getChoreStatus(chore.expectedNextDueAt ?? '').action;
	const pending = completion.pendingChoreId === chore.entityId;
	return (
		<Stage key={`${chore.entityId}:${chore.expectedNextDueAt}`} className="min-h-56 pt-3">
			<div className="flex w-[58%] flex-col items-start gap-1">
				<p className="text-body font-semibold">
					{t('yourTurn')} {text(chore.detail)}
				</p>
				<p className={cn('w-full font-extrabold [overflow-wrap:anywhere]', titleSize(title))}>
					{title}
				</p>
				<Button
					size="lg"
					className="mt-3 aria-disabled:opacity-60"
					aria-label={text(completeTriggerLabel(title, action))}
					// aria-disabled instead of disabled: otherwise the button loses focus while saving.
					aria-disabled={pending}
					onClick={() => {
						if (!pending) completion.check(chore);
					}}
				>
					{pending ? (
						<Loader2 className="animate-spin" aria-hidden />
					) : (
						<Check strokeWidth={2.6} aria-hidden />
					)}
					{t('done')}
				</Button>
			</div>
			<ThingPhoto
				thing={choreThing(title)}
				box={212}
				className="stage-photo absolute right-0 bottom-0"
			/>
			<ChoreCompleteDialog
				open={completion.confirmItem?.entityId === chore.entityId}
				title={title}
				action={action}
				busy={pending}
				error={completion.completeError}
				onCancel={completion.cancel}
				onConfirm={() => void completion.confirm(chore)}
			/>
		</Stage>
	);
}
