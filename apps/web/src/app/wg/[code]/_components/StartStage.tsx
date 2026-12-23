'use client';

import { Check, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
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
import { choreThing, type Thing } from '@/shared/things';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { DoneMoment } from './DoneMoment';

/** Photo left, words in the middle, the button behind them or, next to long words, below. */
function StageRow({ thing, children }: { thing: Thing | undefined; children: ReactNode }) {
	return (
		<Stage className="min-h-24 flex-row items-center gap-3">
			<ThingPhoto thing={thing ?? 'spray'} box={92} className="stage-photo -ml-6" />
			<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2.5">{children}</div>
		</Stage>
	);
}

const words = 'min-w-0 flex-[1_1_max-content]';
const headline =
	'text-[clamp(1.5rem,7.2vw,1.75rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance break-words hyphens-auto';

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
		return failed ? (
			<StageRow thing="spray">
				<p className="text-xl font-bold text-balance">{t('failed')}</p>
			</StageRow>
		) : (
			<Stage className="min-h-24 justify-center">
				<output aria-label={t('loading')} className="flex items-center gap-4">
					<Skeleton className="size-18 rounded-full bg-foreground/10" />
					<span className="flex flex-1 flex-col gap-2">
						<Skeleton className="h-4 w-28 bg-foreground/10" />
						<Skeleton className="h-7 w-40 bg-foreground/10" />
					</span>
				</output>
			</Stage>
		);
	}

	if (completion.done) return <DoneMoment done={completion.done} />;

	if (!chore) {
		return (
			<StageRow thing="sofa">
				<div className={words}>
					<p className={headline}>{t('allDone')}</p>
					<p className="mt-0.5 text-body font-medium text-pretty">{t('allDoneDetail')}</p>
				</div>
			</StageRow>
		);
	}

	const title = text(chore.title);
	const action = getChoreStatus(chore.expectedNextDueAt ?? '').action;
	const pending = completion.pendingChoreId === chore.entityId;
	const due = typeof chore.detail === 'string' ? undefined : chore.detail.key;
	return (
		<StageRow key={`${chore.entityId}:${chore.expectedNextDueAt}`} thing={choreThing(title)}>
			<div className={words}>
				<p className="text-body leading-tight font-semibold" aria-live="polite">
					{pending
						? t('saving')
						: due === 'home.due.today'
							? t('today')
							: due === 'home.due.tomorrow'
								? t('tomorrow')
								: `${t('yourTurn')} ${text(chore.detail)}`}
				</p>
				<p className={headline}>{title}</p>
			</div>
			<Button
				className="h-12 gap-[8px] px-[16px] text-[min(1rem,7vw)] aria-disabled:opacity-60"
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
			<ChoreCompleteDialog
				open={completion.confirmItem?.entityId === chore.entityId}
				title={title}
				action={action}
				busy={pending}
				error={completion.completeError}
				onCancel={completion.cancel}
				onConfirm={() => void completion.confirm(chore)}
			/>
		</StageRow>
	);
}
