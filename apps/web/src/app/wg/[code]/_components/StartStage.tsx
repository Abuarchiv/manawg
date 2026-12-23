'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Button, buttonVariants } from '@/components/ui/button';
import { ReloadIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { useText } from '@/components/wg/use-text';
import type { ChoreDue } from '@/composition/dashboard-data';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import { completionRequestKey } from '@/features/chores/chore-completion';
import { calendarDayDistance, getChoreStatus } from '@/features/chores/chore-status';
import {
	ChoreCompleteDialog,
	completeTriggerLabel,
} from '@/features/chores/components/ChoreCompleteDialog';
import { hyphenated, titleFit } from '@/features/chores/components/ChoreFace';
import { CompletionMark } from '@/features/chores/components/CompletionMark';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { choreThing } from '@/shared/things';
import type { HomeChoreCompletion } from '../_hooks/use-home-chore-completion';
import { DoneMoment } from './DoneMoment';
import { dayLabel } from './day-label';
import { StartCard } from './StartCard';

const words = 'min-w-0 max-w-full';
const headline = 'pb-[0.08em] leading-[0.96] font-cut text-balance break-words hyphens-auto';

function whenTurn(t: ReturnType<typeof useTranslations<'home.stage'>>, dueAt: string | undefined) {
	const days = calendarDayDistance(dueAt ?? '', Date.now());
	if (days === null) return t('yourTurn');
	if (days < 0) return t('overdue', { count: -days });
	if (days === 0) return t('today');
	return days === 1 ? t('tomorrow') : t('inDays', { count: days });
}

/** The member's next chore with its photo, done with one tap. */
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
			<div className="flex min-w-0 flex-wrap items-center gap-3">
				{/* The thing itself without a box: a free day is no card. */}
				<ThingPhoto
					thing={doneToday ? choreThing(doneToday) : hasPlan ? 'sofa' : 'spray'}
					box={76}
				/>
				<div className="min-w-[min(9rem,100%)] flex-1">
					<p className="text-2xl leading-none font-cut break-words hyphens-auto">
						{doneToday ? t('doneToday') : hasPlan ? t('noChore') : t('noPlan')}
					</p>
					{(doneToday || nextOwn) && (
						<p className="mt-0.5 text-meta text-pretty break-words text-muted-foreground hyphens-auto">
							{nextOwn
								? t('nextTurn', { day: dayLabel(nextOwn.nextDueAt, locale), title: nextOwn.title })
								: doneToday}
						</p>
					)}
				</div>
				{!hasPlan && !doneToday && (
					<Link href={choresHref} className={buttonVariants({ className: 'h-11' })}>
						{t('addChore')}
					</Link>
				)}
			</div>
		);
	}

	const title = text(chore.title);
	const action = getChoreStatus(chore.expectedNextDueAt ?? '').action;
	const pending = completion.pendingChoreId === chore.entityId;
	return (
		<StartCard key={`${chore.entityId}:${chore.expectedNextDueAt}`} thing={choreThing(title)}>
			<div className={words}>
				<p className="text-body leading-tight font-semibold text-balance">
					{whenTurn(t, chore.expectedNextDueAt)}
				</p>
				{/* A chore named in a whole sentence steps back a size, and the longest word always fits the line. */}
				<p
					className={cn(headline, 'line-clamp-4 hyphens-manual', hyphenated(title))}
					style={{
						fontSize: `max(1.25rem, min(${title.length > 20 ? 2 : 2.75}rem, ${titleFit(title, 52)}))`,
					}}
				>
					{title}
				</p>
			</div>
			<Button
				className="h-11 gap-[8px] px-[16px] text-[min(1rem,7vw)]"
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
		</StartCard>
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
		<div className="flex flex-wrap items-center gap-3 px-5 pt-1">
			<ThingPhoto thing="router" box={76} className="stage-photo -ml-2" />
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
		</div>
	);
}
