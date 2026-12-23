'use client';

import { Check, Hand, SkipForward } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { getChoreStatus } from '@/features/chores/chore-status';
import { completeTriggerLabel } from '@/features/chores/components/ChoreCompleteDialog';
import { LineFace, type OpenChore, PosterFace } from '@/features/chores/components/ChoreFace';
import { CHORES_HEADING_ID } from '@/features/chores/components/ChoresHeader';
import { formatChoreCadence } from '@/features/chores/components/chore-cadence';
import { rowDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import styles from './chores.module.css';

/** Quick answers show no spinner, it fades in after 180 ms. */
export const LATE_SPINNER = 'animate-in fade-in fill-mode-both delay-180 duration-150';

/**
 * A chore of the plan. What waits for the viewer carries its action in words, everything else a
 * round check. A swipe to the right completes, to the left offers the second action; both are also
 * in the sheet behind a tap.
 */
export function ChoreRow({
	chore,
	assignee,
	isMine,
	busy,
	completing,
	completed,
	highlighted,
	large = false,
	onOpen,
	onComplete,
	onTakeOver,
	onSkip,
}: {
	chore: PlanChore;
	assignee: string;
	isMine: boolean;
	busy: boolean;
	completing: boolean;
	/** The server confirmed the completion: the check draws itself and the row folds away. */
	completed: boolean;
	highlighted: boolean;
	/** As a poster: what the viewer has to do now, and every chore of a picked day. */
	large?: boolean;
	onOpen: OpenChore;
	onComplete: (chore: PlanChore) => void;
	onTakeOver: (chore: PlanChore) => void;
	onSkip: (chore: PlanChore) => void;
}) {
	const t = useTranslations('chores.row');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const completedRef = useRef(false);
	// A completion moves the chore to another section: the row remounts there and focus would fall
	// back to body.
	useEffect(
		() => () => {
			if (!completedRef.current) return;
			requestAnimationFrame(() => {
				if (document.activeElement !== document.body) return;
				document.getElementById(CHORES_HEADING_ID)?.focus({ preventScroll: true });
			});
		},
		[],
	);
	const { state, action, label } = getChoreStatus(chore.nextDueAt);
	const who = !chore.assignedMemberId
		? t('unassigned')
		: isMine
			? t('you')
			: chore.assigneeAbsent
				? t('assigneeAway', { name: assignee })
				: assignee;
	const when =
		state === 'due'
			? render(formatChoreCadence(chore.intervalDays, chore.recurrenceType))
			: state === 'overdue'
				? t('since', { day: rowDay(chore.nextDueAt, locale) })
				: label.key === 'chores.status.inDays'
					? rowDay(chore.nextDueAt, locale)
					: render(label);

	function complete() {
		if (busy) return;
		completedRef.current = true;
		if (action !== 'catchUp') haptic('light');
		onComplete(chore);
	}

	const actionProps = {
		// aria-disabled instead of disabled: the button keeps focus while a request runs.
		'aria-disabled': busy,
		className: cn(
			!completing && 'aria-disabled:opacity-50',
			completed && !large && 'border-yellow bg-yellow text-on-yellow hover:bg-yellow',
		),
	};
	const completeProps = {
		...actionProps,
		'aria-label': render(completeTriggerLabel(chore.title, action)),
		onClick: complete,
	};

	const Face = large ? PosterFace : LineFace;
	// Nobody is on it: no assignee, one who is away, or a day that already passed.
	const needsSomeone =
		!isMine && (!chore.assignedMemberId || chore.assigneeAbsent || state === 'overdue');
	const trigger = needsSomeone ? (
		<Button
			{...actionProps}
			variant={large ? 'default' : 'secondary'}
			aria-label={t('takeOverAria', { title: chore.title })}
			onClick={() => {
				if (!busy) onTakeOver(chore);
			}}
		>
			{busy && <Spinner data-icon="inline-start" aria-hidden />}
			{t('takeOver')}
		</Button>
	) : large || (isMine && state !== 'planned') ? (
		<Button {...completeProps}>
			{completing && !completed ? (
				<Spinner data-icon="inline-start" aria-hidden className={LATE_SPINNER} />
			) : (
				<Check aria-hidden strokeWidth={2.6} className={completed ? styles.drawn : undefined} />
			)}
			{t('done')}
		</Button>
	) : (
		<Button
			{...completeProps}
			variant="outline"
			size="icon"
			className={cn(
				completeProps.className,
				'mr-1 size-7 border-[1.5px] border-input',
				completed && 'scale-115 border-yellow',
			)}
		>
			{completed ? (
				<Check aria-hidden strokeWidth={3} className={cn('size-4', styles.drawn)} />
			) : (
				completing && <Spinner aria-hidden className={LATE_SPINNER} />
			)}
		</Button>
	);

	const second = isMine
		? { icon: SkipForward, label: t('skipSwipe'), onCommit: () => onSkip(chore) }
		: { icon: Hand, label: t('takeOverSwipe'), onCommit: () => onTakeOver(chore) };

	return (
		<li
			id={`chore-${chore.id}`}
			data-slot="item"
			aria-busy={busy}
			className={cn(
				'-mx-5 grid scroll-mt-24 grid-rows-[1fr] transition-[grid-template-rows,opacity] delay-200 duration-260 ease-[cubic-bezier(0.4,0,0.2,1)]',
				completed && 'grid-rows-[0fr] opacity-0',
			)}
		>
			<div className={cn('min-h-0 min-w-0', completed && 'overflow-hidden')}>
				<SwipeRow
					right={
						busy
							? undefined
							: // The row springs back and waits for the answer; sliding out would promise it.
								{ icon: Check, label: t('done'), onCommit: complete }
					}
					left={busy ? undefined : second}
				>
					<div
						className={cn(
							'flex min-w-0 flex-wrap items-center justify-end gap-x-3 px-5 transition-colors duration-700',
							large ? 'py-1.5' : 'py-0.5',
							highlighted && 'bg-lemon',
						)}
					>
						<Face
							chore={chore}
							person={chore.assignedMemberId ? assignee : null}
							pushed={completed}
							onOpen={onOpen}
							action={trigger}
						>
							<span className="sr-only">{t('assignedSr')} </span>
							{who}, {when}
						</Face>
					</div>
				</SwipeRow>
			</div>
		</li>
	);
}

/** A chore as it was done on a day of the calendar. */
export function DoneChore({
	chore,
	isMine,
	onOpen,
}: {
	chore: PlanChore;
	isMine: boolean;
	onOpen: OpenChore;
}) {
	const t = useTranslations('chores.row');
	return (
		<li className="py-1.5">
			<PosterFace
				chore={chore}
				person={chore.lastCompletedByName}
				onOpen={onOpen}
				action={
					<span
						aria-hidden
						className="flex size-10 items-center justify-center rounded-full bg-yellow text-on-yellow"
					>
						<Check className="size-5" strokeWidth={3} />
					</span>
				}
			>
				{isMine
					? t('doneByYou')
					: chore.lastCompletedByName
						? t('doneBy', { name: chore.lastCompletedByName })
						: t('done')}
			</PosterFace>
		</li>
	);
}
