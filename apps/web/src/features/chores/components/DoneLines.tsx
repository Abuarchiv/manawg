'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { CheckIcon, ClockIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { keptReceipt } from '@/features/chores/chore-undo-receipt';
import { LineFace, type OpenChore, PRESS } from '@/features/chores/components/ChoreFace';
import { formatChoreCadence } from '@/features/chores/components/chore-cadence';
import { rowDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { useSmoothHeight } from '@/features/chores/components/use-row-motion';
import { type FinishedChore, undoButtonId } from '@/features/chores/hooks/use-finished-chores';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { choreThing } from '@/shared/things';

/** What was done a moment ago, in its old place: whose turn it is now, and the way back. */
export function JustDone({
	before,
	after,
	next,
	undo,
	memberId,
	onOpen,
}: FinishedChore & {
	/** The chore as it goes on; missing until a reload brings it. */
	after: PlanChore | undefined;
	/** Name of the person who is up next. */
	next: string | null;
	memberId: string;
	onOpen: OpenChore;
}) {
	const { wg } = useWg();
	const t = useTranslations('chores.finished');
	const tShell = useTranslations('shell.ui');
	const locale = useLocale() as Locale;
	const Mark = after?.unsent ? ClockIcon : CheckIcon;
	const day = after ? rowDay(after.nextDueAt, locale, wg.timeZone) : '';
	return (
		<div className="h-full px-5 py-1">
			{/* As high as the strip it replaces. */}
			<div className="flex h-full min-h-18 min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1 rounded-2xl bg-brand p-2.5 text-on-brand">
				<button
					type="button"
					tabIndex={0}
					aria-haspopup="dialog"
					disabled={!after}
					onClick={(event) => onOpen(before.id, event.currentTarget.querySelector('img'), true)}
					className={cn(
						'flex min-h-12 min-w-[min(11rem,100%)] flex-1 items-center gap-3 rounded-xl text-left',
						PRESS,
					)}
				>
					<span className="relative flex shrink-0">
						<ThingTile thing={choreThing(before.title, locale)} size={40} />
						<span
							aria-hidden
							className="absolute -right-1.5 -bottom-1.5 flex size-5.5 items-center justify-center rounded-full bg-on-brand text-brand ring-2 ring-brand"
						>
							<Mark
								className={after?.unsent ? 'size-3.5' : 'size-3'}
								strokeWidth={after?.unsent ? 2.6 : 4}
							/>
						</span>
					</span>
					<span className="flex min-w-0 flex-1 flex-col gap-0.5">
						<span
							data-slot="item-title"
							className="line-clamp-2 text-body font-bold [overflow-wrap:break-word]"
						>
							{t('title', { title: (after ?? before).title })}
						</span>
						{after && (
							<span className="flex min-w-0 items-center gap-1.5 text-meta">
								{next && !after.unsent && <MemberAvatar name={next} size={20} />}
								<span className="min-w-0 [overflow-wrap:break-word]">
									{after.unsent
										? t('unsent')
										: next
											? t('next', {
													who: after.assignedMemberId === memberId ? 'self' : 'other',
													name: next,
													day,
												})
											: t('nextFree', { day })}
								</span>
							</span>
						)}
					</span>
				</button>
				{undo && (
					<span data-slot="item-actions" className="flex shrink-0">
						<Button
							id={undoButtonId(before.id)}
							variant="ghost"
							size="sm"
							aria-label={t('undoAria', { title: before.title })}
							className="bg-white px-3 text-[#0a6938] hover:bg-white/85 hover:text-[#0a6938] active:bg-white"
							onClick={undo}
						>
							{tShell('undo')}
						</Button>
					</span>
				)}
			</div>
		</div>
	);
}

/** A chore as it was done on a day: who did it, and a check that takes it back while that works. */
export function DoneChore({
	chore,
	isMine,
	appear,
	undoing,
	onUndo,
	onOpen,
}: {
	chore: PlanChore;
	isMine: boolean;
	appear?: boolean;
	undoing: boolean;
	onUndo: (chore: PlanChore) => void;
	onOpen: OpenChore;
}) {
	const t = useTranslations('chores.row');
	const tFinished = useTranslations('chores.finished');
	const { wg, identity } = useWg();
	const ref = useSmoothHeight<HTMLLIElement>('done', appear);
	const Mark = chore.unsent ? ClockIcon : CheckIcon;
	const check = (
		<span
			aria-hidden
			className="flex size-7 items-center justify-center rounded-full bg-brand text-on-brand"
		>
			{undoing ? <Spinner className="size-4" /> : <Mark className="size-4" strokeWidth={3} />}
		</span>
	);
	// An earlier round of the week has its own line, but only the last one can be taken back.
	const undoable =
		!chore.earlier && keptReceipt({ shareCode: wg.shareCode, memberId: identity.memberId }, chore);
	return (
		<li ref={ref} className="-mx-5">
			<div className="relative flex min-w-0 items-center gap-x-3 px-5 py-1">
				<LineFace
					chore={chore}
					person={chore.lastCompletedByName}
					onOpen={(id, photo) => onOpen(id, photo, true)}
					action={
						undoable ? (
							<button
								type="button"
								tabIndex={0}
								aria-label={tFinished('undoAria', { title: chore.title })}
								aria-disabled={undoing}
								onClick={() => onUndo(chore)}
								className={cn(
									'-my-1 -mr-1 flex size-11 items-center justify-center rounded-full',
									PRESS,
								)}
							>
								{check}
							</button>
						) : (
							<span className="mr-1">{check}</span>
						)
					}
				>
					{isMine
						? t('doneByYou')
						: chore.lastCompletedByName
							? t('doneBy', { name: chore.lastCompletedByName })
							: t('done')}
				</LineFace>
			</div>
		</li>
	);
}

/** A later round the rhythm will bring. Nobody has it yet, so there is nothing to do here. */
export function ExpectedChore({ chore, onOpen }: { chore: PlanChore; onOpen: OpenChore }) {
	const t = useTranslations('chores.row');
	const render = useMessage();
	return (
		<li className="relative -mx-5 flex min-w-0 items-center px-5 py-1">
			<LineFace chore={chore} person={null} onOpen={onOpen}>
				{t('expected', {
					cadence: render(formatChoreCadence(chore.intervalDays, chore.recurrenceType)),
				})}
			</LineFace>
		</li>
	);
}
