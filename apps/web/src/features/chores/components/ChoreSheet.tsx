'use client';

import {
	CalendarDays,
	ChartNoAxesColumnIncreasing,
	Clock,
	MoreHorizontal,
	Pencil,
	Repeat2,
	Trash2,
	UserRoundCheck,
	UsersRound,
	X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerFooter,
	DrawerTitle,
} from '@/components/ui/drawer';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThingPhoto } from '@/components/ui/thing';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { NextAssignee } from '@/features/chores/chore-completion';
import { choreEffort } from '@/features/chores/chore-edit';
import { getChoreStatus } from '@/features/chores/chore-status';
import { hyphenated } from '@/features/chores/components/ChoreFace';
import { CHORES_HEADING_ID } from '@/features/chores/components/ChoresHeader';
import { CompletionMark } from '@/features/chores/components/CompletionMark';
import { capitalised, formatChoreCadence } from '@/features/chores/components/chore-cadence';
import { formatDay, shortDay } from '@/features/chores/components/chore-dates';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { undoButtonId } from '@/features/chores/hooks/use-finished-chores';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { choreThing, thingTone } from '@/shared/things';
import styles from './chores.module.css';

/** Two actions side by side: equal halves, on a narrow phone each as wide as its words. */
const HALF = 'min-h-11 flex-1 px-[min(1.25rem,2vw)] @max-[18rem]:flex-auto';

const EFFORT_KEYS = { 1: 'light', 2: 'medium', 3: 'heavy' } as const;

interface ChoreSheetActions {
	onComplete: (chore: PlanChore) => void;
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
	swapRequested: boolean;
	nextAssignee: NextAssignee | null;
	/** Photo of the tapped row; it grows into the hero. */
	photo: HTMLElement | null;
}

function Hero({ title, photo }: { title: string; photo: HTMLElement | null }) {
	const thing = choreThing(title);
	const fly = useCallback(
		(node: HTMLDivElement | null) => flyPhoto(photo, node?.querySelector('img') ?? null),
		[photo],
	);
	return (
		<div
			ref={fly}
			className="relative flex h-[min(240px,40dvh)] shrink-0 items-end justify-center"
			style={{ '--tone': thingTone(thing) } as CSSProperties}
		>
			<span aria-hidden className={cn('absolute inset-x-0 top-0 h-[84%]', styles.loud)} />
			<ThingPhoto thing={thing} box={216} className="thing-shadow relative" />
		</div>
	);
}

function DueValue({ iso }: { iso: string }) {
	const t = useTranslations('chores.sheet');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { state, label } = getChoreStatus(iso);
	if (state === 'unknown') return render(label);
	const date = shortDay(iso, locale);
	const day =
		state === 'due'
			? t('today', { date })
			: label.key === 'chores.status.tomorrow'
				? t('tomorrow', { date })
				: capitalised(formatDay(iso, locale, { weekday: 'long', day: 'numeric', month: 'short' }));
	if (state !== 'overdue') return day;
	return (
		<span className="flex flex-col">
			{day}
			<span className="text-meta font-medium text-destructive-text">{render(label)}</span>
		</span>
	);
}

function SheetBody({
	chore,
	assignee,
	isMine,
	isAdmin,
	busy,
	completing,
	completed,
	swapRequested,
	nextAssignee,
	photo,
	...actions
}: ChoreSheetProps) {
	const t = useTranslations('chores.sheet');
	const tRow = useTranslations('chores.row');
	const tDetails = useTranslations('chores.details');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const cadence = capitalised(render(formatChoreCadence(chore.intervalDays, chore.recurrenceType)));
	const effort = EFFORT_KEYS[choreEffort(chore) as keyof typeof EFFORT_KEYS] ?? 'light';
	return (
		<>
			{/* The lines run out softly above the buttons, so it shows that there is more. */}
			<div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain mask-b-from-[calc(100%-1.5rem)] pb-3">
				<Hero title={chore.title} photo={photo} />
				<div className="flex flex-col gap-2 px-5 pt-3 text-center">
					<DrawerTitle
						className={cn(
							'text-3xl font-extrabold text-balance [overflow-wrap:anywhere]',
							hyphenated(chore.title),
						)}
					>
						{chore.title}
					</DrawerTitle>
					{chore.notes && (
						<p className="text-body whitespace-pre-line text-muted-foreground [overflow-wrap:anywhere]">
							{chore.notes}
						</p>
					)}
				</div>
				<div className="flex flex-col px-5 py-3">
					<DetailRow icon={UsersRound} label={t('assigned')}>
						{chore.assignedMemberId ? (
							<>
								<MemberAvatar name={assignee} size={30} />
								{isMine
									? tRow('you')
									: chore.assigneeAbsent
										? tRow('assigneeAway', { name: assignee })
										: assignee}
							</>
						) : (
							tRow('unassigned')
						)}
					</DetailRow>
					<DetailRow icon={CalendarDays} label={t('due')}>
						<DueValue iso={chore.nextDueAt} />
					</DetailRow>
					<DetailRow icon={Repeat2} label={t('rhythm')}>
						{chore.scheduleMode === 'fixed' ? t('fixedSchedule', { cadence }) : cadence}
					</DetailRow>
					<DetailRow icon={ChartNoAxesColumnIncreasing} label={tDetails('effort')}>
						{tDetails(`effortLevel.${effort}`)}
					</DetailRow>
					<DetailRow icon={UserRoundCheck} label={t('after')}>
						{nextAssignee ? (
							<>
								<MemberAvatar name={nextAssignee.name} size={30} />
								{nextAssignee.isSelf ? tRow('you') : nextAssignee.name}
							</>
						) : (
							t('nobodyAvailable')
						)}
					</DetailRow>
					{chore.lastCompletedAt && chore.lastCompletedByName && (
						<DetailRow icon={Clock} label={t('last')}>
							<MemberAvatar name={chore.lastCompletedByName} size={30} />
							{t('lastValue', {
								name: chore.lastCompletedByName,
								date: shortDay(chore.lastCompletedAt, locale),
							})}
						</DetailRow>
					)}
				</div>
			</div>
			{/* Over the hero, outside the scroll area: closing stays in reach however long the notes are. */}
			<div className="absolute inset-x-4 top-4 flex justify-between">
				<DrawerClose
					render={
						<Button
							variant="outline"
							size="icon"
							className="border-transparent dark:bg-background"
							aria-label={t('close')}
						/>
					}
				>
					<X aria-hidden />
				</DrawerClose>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<Button
								variant="outline"
								size="icon"
								className="border-transparent dark:bg-background"
								aria-label={t('actionsAria', { title: chore.title })}
							/>
						}
					>
						<MoreHorizontal aria-hidden />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="w-56 max-w-(--available-width)">
						<DropdownMenuItem disabled={busy} onClick={() => actions.onEdit(chore)}>
							<Pencil aria-hidden />
							{t('edit')}
						</DropdownMenuItem>
						{isAdmin && (
							<DropdownMenuItem
								variant="destructive"
								disabled={busy}
								onClick={() => actions.onRemove(chore)}
							>
								<Trash2 aria-hidden />
								{t('remove')}
							</DropdownMenuItem>
						)}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>
			<DrawerFooter className="@container gap-3 px-[min(1.25rem,5vw)] pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
				<div className="flex flex-wrap gap-3">
					{isMine ? (
						<Button
							variant="secondary"
							className={HALF}
							disabled={busy || swapRequested}
							onClick={() => actions.onSwap(chore)}
						>
							{t(swapRequested ? 'swapRequested' : 'swap')}
						</Button>
					) : (
						<Button
							variant="secondary"
							className={HALF}
							disabled={busy}
							onClick={() => actions.onTakeOver(chore)}
						>
							{tRow('takeOver')}
						</Button>
					)}
					<Button
						variant="secondary"
						className={HALF}
						disabled={busy}
						onClick={() => actions.onSkip(chore)}
					>
						{tRow('skip')}
					</Button>
				</div>
				<Button
					size="lg"
					// aria-disabled instead of disabled: the button keeps focus while the request runs.
					aria-disabled={busy}
					className={cn(
						'px-[min(1.5rem,5vw)]',
						completed && 'bg-yellow text-on-yellow hover:bg-yellow',
						!completing && 'aria-disabled:opacity-50',
						completing && 'motion-safe:scale-[0.98]',
					)}
					onClick={() => {
						if (busy) return;
						haptic('light');
						actions.onComplete(chore);
					}}
				>
					<CompletionMark
						completing={completing}
						completed={completed}
						className="@max-[10rem]:hidden"
					/>
					{t('complete')}
				</Button>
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
