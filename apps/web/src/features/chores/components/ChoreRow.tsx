'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon, HandIcon, SkipIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { PersonPanel } from '@/components/wg/lead-card';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useWg } from '@/components/wg/WgContextProvider';
import { completeTriggerLabel, getChoreStatus, needsSomeone } from '@/features/chores/chore-status';
import { LineFace, type OpenChore } from '@/features/chores/components/ChoreFace';
import { CHORES_HEADING_ID } from '@/features/chores/components/ChoresHeader';
import { CompletionMark } from '@/features/chores/components/CompletionMark';
import { formatChoreCadence } from '@/features/chores/components/chore-cadence';
import { rowDay, rowDayKind } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { JustDone } from '@/features/chores/components/DoneLines';
import { useSmoothHeight } from '@/features/chores/components/use-row-motion';
import { type FinishedChore, undoButtonId } from '@/features/chores/hooks/use-finished-chores';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import styles from './chores.module.css';

interface ChoreRowProps {
	chore: PlanChore;
	assignee: string;
	memberId: string;
	busy: boolean;
	completing: boolean;
	/** The server confirmed the completion: the check draws itself. */
	completed: boolean;
	/** Done a moment ago: the row says who is next and offers the undo. */
	finished?: (FinishedChore & { after: PlanChore | undefined; next: string | null }) | undefined;
	highlighted: boolean;
	/** On a strip in the color of its person: the chore that counts now. */
	lead?: boolean;
	/** The day already stands beside the row, so it says the rhythm instead. */
	dated?: boolean;
	/** The row turns up in a plan that is already on screen. */
	appear?: boolean;
	onOpen: OpenChore;
	onComplete: (chore: PlanChore) => void;
	onTakeOver: (chore: PlanChore) => void;
	onSkip: (chore: PlanChore) => void;
}

/**
 * What waits for the viewer carries its action in words, everything else a round check. A swipe to
 * the right completes, to the left offers the second action; both are also in the sheet behind a tap.
 */
function OpenRow({
	chore,
	assignee,
	memberId,
	busy,
	completing,
	completed,
	highlighted,
	lead = false,
	dated = false,
	onOpen,
	onComplete,
	onTakeOver,
	onSkip,
}: ChoreRowProps) {
	const { wg } = useWg();
	const t = useTranslations('chores.row');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { state, action, label } = getChoreStatus(chore.nextDueAt, wg.timeZone);
	const isMine = chore.assignedMemberId === memberId;
	const open = needsSomeone(chore, memberId, wg.timeZone);
	const due = {
		day: rowDay(chore.nextDueAt, locale, wg.timeZone),
		kind: rowDayKind(chore.nextDueAt, wg.timeZone),
	};
	const since = state === 'overdue' && t('since', due);
	const when =
		since ||
		(state === 'due' || dated
			? // Beside a button there is only room for who; the rhythm is in the sheet.
				!open && render(formatChoreCadence(chore.intervalDays, chore.recurrenceType))
			: label.key === 'chores.status.inDays'
				? rowDay(chore.nextDueAt, locale, wg.timeZone)
				: render(label));
	const who = isMine
		? t('you')
		: chore.assigneeAbsent
			? t('assigneeAwayShort', { name: assignee })
			: assignee;

	function complete() {
		if (busy) return;
		if (action !== 'catchUp') haptic('light');
		onComplete(chore);
	}

	const actionProps = {
		// aria-disabled instead of disabled: the button keeps focus while a request runs.
		'aria-disabled': busy,
		className: cn(
			!completing && 'aria-disabled:opacity-50',
			completing && 'motion-safe:scale-[0.97]',
			completed && 'border-brand bg-brand text-on-brand hover:bg-brand',
		),
		size: lead ? ('default' as const) : ('sm' as const),
	};
	const completeProps = {
		...actionProps,
		'aria-label': render(completeTriggerLabel(chore.title, action)),
		onClick: complete,
	};
	const mark = { completing, completed };

	const trigger = open ? (
		<Button
			{...actionProps}
			variant={lead ? 'default' : 'secondary'}
			aria-label={t('takeOverAria', { title: chore.title })}
			onClick={() => {
				if (!busy) onTakeOver(chore);
			}}
		>
			{busy && <Spinner data-icon="inline-start" aria-hidden />}
			{t('takeOver')}
		</Button>
	) : isMine && state !== 'planned' ? (
		<Button {...completeProps}>
			<CompletionMark {...mark} />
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
				completed && 'scale-115 border-brand',
			)}
		>
			{completing && <CompletionMark {...mark} strokeWidth={3} className="[&_svg]:size-4" />}
		</Button>
	);

	const second = isMine
		? { icon: SkipIcon, label: t('skipSwipe'), onCommit: () => onSkip(chore) }
		: { icon: HandIcon, label: t('takeOverSwipe'), onCommit: () => onTakeOver(chore) };
	const face = (
		<LineFace
			chore={chore}
			// On the strip the color says whose it is.
			person={chore.assignedMemberId && !lead ? assignee : null}
			pushed={completed}
			onOpen={onOpen}
			action={trigger}
			whole={lead}
		>
			{chore.assignedMemberId ? (
				<>
					<span className="sr-only">{t('assignedSr')} </span>
					{when ? `${who}, ${when}` : who}
				</>
			) : since ? (
				t('freeSince', due)
			) : (
				[t('free'), when].filter(Boolean).join(', ')
			)}
		</LineFace>
	);
	return (
		<SwipeRow
			right={
				busy
					? undefined
					: // The row springs back and waits for the answer; sliding out would promise it.
						{ icon: CheckIcon, label: t('done'), onCommit: complete }
			}
			left={busy ? undefined : second}
		>
			{lead ? (
				<div
					className={cn('px-5 py-1 transition-colors duration-700', highlighted && 'bg-brand-soft')}
				>
					{/* The same strip as `JustDone`, so it only turns green when the chore is done. */}
					<PersonPanel
						name={chore.assignedMemberId ? assignee : null}
						done={completed}
						className="flex min-h-15 flex-wrap items-center justify-end gap-x-2 gap-y-1 rounded-2xl p-2"
					>
						{face}
					</PersonPanel>
				</div>
			) : (
				<div
					className={cn(
						'relative flex min-w-0 flex-wrap items-center justify-end gap-x-3 px-5 py-1 transition-colors duration-700',
						highlighted && 'bg-brand-soft',
					)}
				>
					{face}
				</div>
			)}
		</SwipeRow>
	);
}

/** A chore of the plan: a line, the strip of the one that counts now, or for a few seconds what was just done. */
export function ChoreRow(props: ChoreRowProps) {
	const { chore, finished, lead, appear } = props;
	const view = finished ? 'done' : lead ? 'lead' : 'line';
	const ref = useSmoothHeight<HTMLLIElement>(finished?.leaving ? 'gone' : view, appear);
	const first = useRef(view);
	const changed = appear || first.current !== view;
	// React keeps quiet while it removes the focused button, so this still knows where focus was.
	const focused = useRef(false);

	// The pressed button is gone: focus goes on to the undo, or to what stands there now.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs when the row changes its shape.
	useLayoutEffect(() => {
		if (!focused.current || document.activeElement !== document.body) return;
		const next =
			document.getElementById(undoButtonId(chore.id)) ??
			ref.current?.querySelector<HTMLElement>('[data-slot="item-actions"] button') ??
			ref.current?.querySelector('button');
		next?.focus({ preventScroll: true });
	}, [view]);
	useEffect(
		() => () => {
			if (!focused.current) return;
			requestAnimationFrame(() => {
				if (document.activeElement !== document.body) return;
				document.getElementById(CHORES_HEADING_ID)?.focus({ preventScroll: true });
			});
		},
		[],
	);

	return (
		<li
			ref={ref}
			id={`chore-${chore.id}`}
			data-slot="item"
			aria-busy={props.busy}
			onFocus={() => {
				focused.current = true;
			}}
			onBlur={() => {
				focused.current = false;
			}}
			className={cn(
				'-mx-5 scroll-mt-24 transition-opacity duration-300',
				finished?.leaving && 'h-0 overflow-clip opacity-0',
			)}
		>
			<div key={view} className={cn('h-full min-w-0', changed && styles.settle)}>
				{finished ? (
					<JustDone {...finished} memberId={props.memberId} onOpen={props.onOpen} />
				) : (
					<OpenRow {...props} />
				)}
			</div>
		</li>
	);
}
