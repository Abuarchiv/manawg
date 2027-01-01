'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
	CalendarIcon,
	ForwardIcon,
	MoreIcon,
	PencilIcon,
	TrashIcon,
	UndoIcon,
} from '@/components/ui/icons';
import { DayRow } from '@/components/wg/DayRow';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { NextAssignee } from '@/features/chores/chore-completion';
import { keptReceipt } from '@/features/chores/chore-undo-receipt';
import { ChoreHero, DueValue } from '@/features/chores/components/ChoreHero';
import { ChoreRemindButton } from '@/features/chores/components/ChoreRemindButton';
import { CHORES_HEADING_ID } from '@/features/chores/components/ChoresHeader';
import { CompletionMark } from '@/features/chores/components/CompletionMark';
import { capitalised, formatChoreCadence } from '@/features/chores/components/chore-cadence';
import { shortDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { NoteChecklist } from '@/features/chores/components/NoteChecklist';
import { doneAtOn, doneDays } from '@/features/chores/done-day';
import { undoButtonId } from '@/features/chores/hooks/use-finished-chores';
import { noteChecklist } from '@/features/chores/note-checklist';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';

/** Two actions side by side: equal halves, on a narrow phone each as wide as its words. */
const HALF = 'min-h-11 flex-1 px-[min(1.25rem,2vw)] @max-[18rem]:flex-auto';

interface ChoreSheetActions {
	/** `doneAt` is given when it was done on an earlier day. */
	onComplete: (chore: PlanChore, doneAt?: number) => void;
	/** Takes back the last completion. */
	onUndo: (chore: PlanChore) => void;
	onTakeOver: (chore: PlanChore) => void;
	onSwap: (chore: PlanChore) => void;
	onSkip: (chore: PlanChore) => void;
	onEdit: (chore: PlanChore) => void;
	onRemove: (chore: PlanChore) => void;
}

interface ChoreSheetProps extends ChoreSheetActions {
	chore: PlanChore;
	assignee: string;
	isMine: boolean;
	isAdmin: boolean;
	busy: boolean;
	completing: boolean;
	/** The server confirmed the completion: the check draws itself, then the sheet leaves. */
	completed: boolean;
	nextAssignee: NextAssignee | null;
	/** Photo of the tapped row; it grows into the hero. */
	photo: HTMLElement | null;
	/** Opened from a round that is done: the next one is not offered as done by mistake. */
	done: boolean;
}

function SheetBody({
	chore,
	assignee,
	isMine,
	isAdmin,
	busy,
	completing,
	completed,
	nextAssignee,
	photo,
	done,
	...actions
}: ChoreSheetProps) {
	const t = useTranslations('chores.sheet');
	const tRow = useTranslations('chores.row');
	const tDetails = useTranslations('chores.details');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const cadence = capitalised(render(formatChoreCadence(chore.intervalDays, chore.recurrenceType)));
	const checklist = noteChecklist(chore.notes);
	// Without flatmates nobody is next and nobody can swap.
	const { wg, identity, members } = useWg();
	const alone = members.filter(({ active }) => active).length < 2;
	const undoable = keptReceipt({ shareCode: wg.shareCode, memberId: identity.memberId }, chore);
	/** The earlier day it was done on; null while it is done now. */
	const [doneDay, setDoneDay] = useState<string | null>(null);
	const { first, yesterday, today } = doneDays(chore, wg.timeZone);
	return (
		<>
			<SheetBar
				named={false}
				title={t('title')}
				action={
					<DropdownMenu>
						<DropdownMenuTrigger
							render={
								<Button
									variant="secondary"
									size="icon"
									aria-label={t('actionsAria', { title: chore.title })}
								/>
							}
						>
							<MoreIcon aria-hidden />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end" className="w-56 max-w-(--available-width)">
							<DropdownMenuItem disabled={busy} onClick={() => actions.onEdit(chore)}>
								<PencilIcon aria-hidden />
								{t('edit')}
							</DropdownMenuItem>
							<DropdownMenuItem disabled={busy} onClick={() => actions.onSkip(chore)}>
								<ForwardIcon aria-hidden />
								{tRow('skip')}
							</DropdownMenuItem>
							{first < today && (
								<DropdownMenuItem disabled={busy} onClick={() => setDoneDay(yesterday)}>
									<CalendarIcon aria-hidden />
									{t('doneEarlier')}
								</DropdownMenuItem>
							)}
							{undoable && (
								<DropdownMenuItem disabled={busy} onClick={() => actions.onUndo(chore)}>
									<UndoIcon aria-hidden />
									{t('undoDone')}
								</DropdownMenuItem>
							)}
							{isAdmin && (
								<DropdownMenuItem
									variant="destructive"
									disabled={busy}
									onClick={() => actions.onRemove(chore)}
								>
									<TrashIcon aria-hidden />
									{t('remove')}
								</DropdownMenuItem>
							)}
						</DropdownMenuContent>
					</DropdownMenu>
				}
			/>
			{/* The lines run out softly above the buttons, so it shows that there is more. The space above
			    the panel belongs to the scroller, or its edge would cut off the thing that looks out. */}
			<div className="-mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain mask-b-from-[calc(100%-1.5rem)] pt-3 pb-3">
				<ChoreHero chore={chore} person={chore.assignedMemberId ? assignee : null} photo={photo}>
					<span className="font-semibold">
						<span className="sr-only">{t('assigned')}: </span>
						{!chore.assignedMemberId
							? tRow('unassigned')
							: isMine
								? tRow('you')
								: chore.assigneeAbsent
									? tRow('assigneeAwayShort', { name: assignee })
									: assignee}
					</span>
					<span>
						<span className="sr-only">{t('due')}: </span>
						<DueValue iso={chore.nextDueAt} />
					</span>
					<span className="text-muted-foreground">
						<span className="sr-only">{t('rhythm')}: </span>
						{chore.scheduleMode === 'fixed' ? t('fixedSchedule', { cadence }) : cadence}
					</span>
				</ChoreHero>
				<div className="flex flex-col px-5 py-3">
					{checklist && (
						<div className="flex flex-col pb-2">
							<p className="text-meta text-muted-foreground">{tDetails('notes')}</p>
							<NoteChecklist lines={checklist} />
						</div>
					)}
					{!alone && (
						<DetailRow label={t('after')}>
							{nextAssignee ? (
								<>
									<MemberAvatar name={nextAssignee.name} size={32} />
									{nextAssignee.isSelf ? tRow('you') : nextAssignee.name}
								</>
							) : (
								t('nobodyAvailable')
							)}
						</DetailRow>
					)}
					{chore.lastCompletedAt && chore.lastCompletedByName && (
						<DetailRow label={t('last')}>
							<MemberAvatar name={chore.lastCompletedByName} size={32} />
							{t('lastValue', {
								name: chore.lastCompletedByName,
								date: shortDay(chore.lastCompletedAt, locale, wg.timeZone),
							})}
						</DetailRow>
					)}
				</div>
			</div>
			<DrawerFooter className="@container gap-3 px-[min(1.25rem,5vw)] pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
				<div className="flex flex-wrap gap-3 empty:hidden">
					{isMine ? (
						!alone && (
							<Button
								variant="secondary"
								className={HALF}
								disabled={busy || chore.swapRequested}
								onClick={() => actions.onSwap(chore)}
							>
								{t(chore.swapRequested ? 'swapRequested' : 'swap')}
							</Button>
						)
					) : (
						<>
							<ChoreRemindButton chore={chore} name={assignee} className={HALF} />
							<Button
								variant="secondary"
								className={HALF}
								disabled={busy}
								onClick={() => actions.onTakeOver(chore)}
							>
								{tRow('takeOver')}
							</Button>
						</>
					)}
				</div>
				{doneDay !== null && (
					<DayRow
						id="chore-done-day"
						label={t('doneOn')}
						value={doneDay}
						today={today}
						empty={t('today', { date: shortDay(new Date().toISOString(), locale, wg.timeZone) })}
						min={first}
						max={today}
						disabled={busy}
						// iOS offers days outside of min and max.
						onChange={(day) => setDoneDay(day && ([first, day, today].sort()[1] ?? day))}
					/>
				)}
				{(!done || doneDay !== null) && (
					<Button
						size="lg"
						// aria-disabled instead of disabled: the button keeps focus while the request runs.
						aria-disabled={busy}
						className={cn(
							'px-[min(1.5rem,5vw)]',
							completed && 'bg-brand text-on-brand hover:bg-brand',
							!completing && 'aria-disabled:opacity-50',
							completing && 'motion-safe:scale-[0.98]',
						)}
						onClick={() => {
							if (busy) return;
							haptic('light');
							const earlier = doneDay && doneDay < today;
							actions.onComplete(
								chore,
								earlier ? doneAtOn(doneDay, chore, wg.timeZone) : undefined,
							);
						}}
					>
						<CompletionMark
							completing={completing}
							completed={completed}
							className="@max-[10rem]:hidden"
						/>
						{t(isMine || !chore.assignedMemberId ? 'complete' : 'completeForOther')}
					</Button>
				)}
			</DrawerFooter>
		</>
	);
}

/** Everything about one chore, opened by a tap on its row. */
export function ChoreSheet({
	open,
	onClose,
	chore,
	gone,
	children,
	...body
}: Omit<ChoreSheetProps, 'chore'> & {
	open: boolean;
	onClose: () => void;
	chore: PlanChore | undefined;
	/** The chore was done here: focus goes to the undo in its row, or to the page heading. */
	gone: () => boolean;
	children?: ReactNode;
}) {
	// While it slides away the sheet keeps what it showed, not the next round of the chore.
	const [shown, setShown] = useState(chore);
	if (open && chore && chore !== shown) setShown(chore);
	return (
		<Drawer
			open={open && Boolean(chore)}
			showSwipeHandle={false}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<DrawerContent
				finalFocus={() =>
					!gone() ||
					(document.getElementById(undoButtonId(shown?.id ?? '')) ??
						document.getElementById(CHORES_HEADING_ID))
				}
			>
				{shown && <SheetBody key={shown.id} chore={shown} {...body} />}
				{children}
			</DrawerContent>
		</Drawer>
	);
}
