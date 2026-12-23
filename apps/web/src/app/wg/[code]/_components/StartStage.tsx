'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ReloadIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { Stage } from '@/components/wg/Stage';
import { useText } from '@/components/wg/use-text';
import type { ChoreDue } from '@/composition/dashboard-data';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import { completionRequestKey } from '@/features/chores/chore-completion';
import { calendarDayDistance, getChoreStatus } from '@/features/chores/chore-status';
import {
	ChoreCompleteDialog,
	completeTriggerLabel,
} from '@/features/chores/components/ChoreCompleteDialog';
import { CompletionMark } from '@/features/chores/components/CompletionMark';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { choreThing, type Thing } from '@/shared/things';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { DoneMoment, StageBadge } from './DoneMoment';
import { dayLabel } from './day-label';

/** Photo left, words in the middle, the button behind them or, next to long words, below. */
function StageRow({
	thing,
	done = false,
	children,
}: {
	thing: Thing;
	done?: boolean;
	children: ReactNode;
}) {
	return (
		<Stage className="@container min-h-24 flex-row items-center gap-3">
			{/* Doubled text on the smallest phone needs the whole width for its words. */}
			<span className="relative shrink-0 @max-[10rem]:hidden">
				<ThingPhoto thing={thing} box={92} className="stage-photo -ml-6" />
				{done && <StageBadge className="-right-1 -bottom-1 size-9" size="size-5.5" />}
			</span>
			<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2.5">{children}</div>
		</Stage>
	);
}

const words = 'min-w-0 flex-[1_1_max-content]';
const headline =
	'pb-[0.08em] text-[clamp(1.5rem,7.2vw,1.75rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance break-words hyphens-auto';

function whenTurn(t: ReturnType<typeof useTranslations<'home.stage'>>, dueAt: string | undefined) {
	const days = calendarDayDistance(dueAt ?? '', Date.now());
	if (days === null) return t('yourTurn');
	if (days < 0) return t('overdue', { count: -days });
	if (days === 0) return t('today');
	return days === 1 ? t('tomorrow') : t('inDays', { count: days });
}

/** Top of the start page: the member's next chore with its photo, done with one tap. */
export function StartStage({
	chore,
	later,
	onShowLater,
	nextOwn,
	waiting,
	doneToday,
	hasPlan,
	choresHref,
	completion,
}: {
	chore: TodayImportantItem | undefined;
	/** The member's other chores, listed as rows further down. */
	later: TodayImportantItem[];
	onShowLater: () => void;
	/** Shown while `chore` is missing. */
	nextOwn: ChoreDue | undefined;
	/** Done here, but not sent yet. */
	waiting: ChoreDue | undefined;
	/** Title of the chore finished last today; without one, the day never had any. */
	doneToday: string | undefined;
	hasPlan: boolean;
	choresHref: string;
	completion: HomeChoreCompletion;
}) {
	const t = useTranslations('home.stage');
	const text = useText();
	const locale = useLocale() as Locale;

	const { queuedUndo } = completion;
	const done =
		completion.done ??
		(!chore && waiting
			? {
					title: waiting.title,
					message: text({
						key: 'chores.completion.queued',
						values: { title: waiting.title },
					}),
					undo: queuedUndo?.key === completionRequestKey(waiting) ? queuedUndo.undo : undefined,
					waiting: true,
				}
			: undefined);
	if (done) return <DoneMoment done={done} />;

	if (!chore) {
		return (
			<StageRow
				thing={doneToday ? choreThing(doneToday) : hasPlan ? 'sofa' : 'spray'}
				done={Boolean(doneToday)}
			>
				<div className={words}>
					{doneToday && (
						<p className="text-body leading-tight font-semibold break-words hyphens-auto">
							{doneToday}
						</p>
					)}
					<p className={headline}>
						{doneToday ? t('doneToday') : hasPlan ? t('noChore') : t('noPlan')}
					</p>
					{nextOwn && (
						<p className="mt-1 text-body leading-tight font-medium text-pretty break-words hyphens-auto">
							{t('nextTurn', { day: dayLabel(nextOwn.nextDueAt, locale), title: nextOwn.title })}
						</p>
					)}
				</div>
				{!hasPlan && !doneToday && (
					<Link href={choresHref} className={buttonVariants({ className: 'h-12 text-base' })}>
						{t('addChore')}
					</Link>
				)}
			</StageRow>
		);
	}

	const title = text(chore.title);
	const action = getChoreStatus(chore.expectedNextDueAt ?? '').action;
	const pending = completion.pendingChoreId === chore.entityId;
	return (
		<StageRow key={`${chore.entityId}:${chore.expectedNextDueAt}`} thing={choreThing(title)}>
			<div className={words}>
				<p className="text-body leading-tight font-semibold text-balance">
					{whenTurn(t, chore.expectedNextDueAt)}
				</p>
				{/* A chore named in a whole sentence steps back a size instead of filling the stage. */}
				<p className={cn(headline, 'line-clamp-3', title.length > 36 && 'text-xl leading-tight')}>
					{title}
				</p>
			</div>
			<Button
				className="h-12 gap-[8px] px-[16px] text-[min(1rem,7vw)]"
				aria-label={text(completeTriggerLabel(title, action))}
				data-complete={chore.entityId}
				// aria-disabled instead of disabled: otherwise the button loses focus while saving.
				aria-disabled={pending}
				onClick={() => {
					if (pending) return;
					if (action !== 'catchUp') haptic('light');
					completion.check(chore, 'stage');
				}}
			>
				<CompletionMark completing={pending} completed={false} />
				{t('done')}
			</Button>
			{later[0] && (
				// A row of its own, so that the button stays next to the chore it belongs to.
				<button
					type="button"
					onClick={onShowLater}
					className="relative flex min-w-0 basis-full flex-wrap gap-x-1.5 rounded-md text-left text-meta leading-snug font-medium outline-none after:absolute after:-inset-x-2 after:-inset-y-3 focus-visible:ring-3 focus-visible:ring-ring"
				>
					<span className="shrink-0">{t('afterwards', { count: later.length })}</span>
					<span className="min-w-0 flex-[1_1_6rem] truncate font-semibold">
						{text(later[0].title)}
					</span>
				</button>
			)}
			<ChoreCompleteDialog
				open={completion.confirmItem?.entityId === chore.entityId}
				title={title}
				busy={pending}
				error={completion.completeError}
				onCancel={completion.cancel}
				onConfirm={() => void completion.confirm(chore, 'stage')}
			/>
		</StageRow>
	);
}

/** The start page could not be read at all: say so once, with the way to try again. */
export function FailedStage({
	message,
	busy,
	onRetry,
}: {
	message: string;
	busy: boolean;
	onRetry: () => void;
}) {
	const t = useTranslations('home.page');
	return (
		<Stage className="min-h-24 flex-row flex-wrap items-center gap-3">
			<ThingPhoto thing="router" box={92} className="stage-photo -ml-6" />
			{/* With enlarged text the words need the whole width and move below the photo. */}
			<div role="alert" className="flex min-w-0 flex-[1_1_9rem] flex-col items-start gap-3">
				<p className="text-[min(1.125rem,7.5vw)] leading-snug font-bold text-pretty break-words hyphens-auto">
					{message}
				</p>
				<Button
					// aria-disabled instead of disabled: otherwise the button loses focus while loading.
					aria-disabled={busy}
					onClick={busy ? undefined : onRetry}
					className="text-[min(0.875rem,7vw)] aria-disabled:opacity-60"
				>
					{busy ? <ReloadIcon className="animate-spin" aria-hidden /> : <ReloadIcon aria-hidden />}
					{t('reload')}
				</Button>
			</div>
		</Stage>
	);
}
