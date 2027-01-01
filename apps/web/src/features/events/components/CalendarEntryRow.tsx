import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useWg } from '@/components/wg/WgContextProvider';
import type { ChoreOccurrence } from '@/features/events/calendar-grid';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import type { CalendarEntry } from '@/features/events/components/calendar-entries';
import { EntryPicture } from '@/features/events/components/EntryPicture';
import { recurrenceLabel } from '@/features/events/components/recurrence-label';
import {
	type EventOccurrence,
	formatEventTimeOfDay,
	formatEventTimeRange,
} from '@/features/events/events';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** The way to check off a chore of the viewer that is due. */
export interface CheckOff {
	/** Names the chore for screen readers. */
	label: string;
	busy: boolean;
	onDone: () => void;
}

/** What every row of the page needs to know apart from its own entry. */
export interface CalendarRowContext {
	wgBaseHref: string;
	/** The event behind an occurrence, which itself only knows that it repeats. */
	eventsById: ReadonlyMap<string, CalendarEvent>;
	/** `picture` is the tapped photo, which grows into the hero of the sheet. */
	onSelect: (occurrence: EventOccurrence, picture: HTMLElement | null) => void;
	/** Null for a chore of someone else or one that is not due yet. */
	checkOff: (chore: ChoreOccurrence) => CheckOff | null;
}

/** One line of a day; the whole of it can be tapped. */
export const CALENDAR_ROW =
	'flex min-h-13 w-full min-w-0 items-center gap-x-3 gap-y-1 rounded-xl py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]';

/**
 * A chore or an event with its picture. With `day` it is a row of that day and
 * shows the note too.
 */
export function CalendarEntryRow({
	entry,
	day,
	todayStart,
	wgBaseHref,
	eventsById,
	onSelect,
	checkOff,
}: CalendarRowContext & {
	entry: CalendarEntry;
	day?: Date;
	todayStart: Date;
}) {
	const t = useTranslations('events');
	const tRow = useTranslations('chores.row');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { members, identity } = useWg();
	const { title } = entry.kind === 'chore' ? entry.chore : entry.occurrence;

	const member =
		entry.kind === 'chore' &&
		members.find((candidate) => candidate.id === entry.chore.assignedMemberId);

	function details(): string {
		if (entry.kind === 'chore') {
			if (!member) return tRow('free');
			return member.id === identity.memberId ? t('agenda.you') : member.name;
		}
		const { occurrence } = entry;
		// A span that began before today names its start day too.
		const time = () =>
			render(
				!occurrence.allDay && new Date(occurrence.startsAt) < (day ?? todayStart)
					? formatEventTimeRange(occurrence, locale)
					: formatEventTimeOfDay(occurrence, locale),
			);
		return [
			time(),
			occurrence.location,
			occurrence.recurring &&
				render(recurrenceLabel(eventsById.get(occurrence.eventId)?.recurrence)).toLowerCase(),
		]
			.filter(Boolean)
			.join(', ');
	}

	const detail = details();
	const note = day && entry.kind === 'event' ? entry.occurrence.description : null;
	const content = (
		<>
			<EntryPicture entry={entry} size={40} />
			<span className="@container flex min-w-0 flex-1 flex-col gap-0.5">
				<span className="text-body font-semibold break-words @max-[10rem]:hyphens-auto">
					{title}
				</span>
				{detail && <span className="text-meta break-words text-muted-foreground">{detail}</span>}
				{note && (
					<span className="line-clamp-2 text-meta break-words text-muted-foreground">{note}</span>
				)}
			</span>
		</>
	);
	if (entry.kind === 'event') {
		return (
			<button
				type="button"
				tabIndex={0}
				onClick={(event) => onSelect(entry.occurrence, event.currentTarget.querySelector('img'))}
				className={CALENDAR_ROW}
			>
				{content}
			</button>
		);
	}
	const link = (
		<Link
			href={`${wgBaseHref}/chores?chore=${encodeURIComponent(entry.chore.choreId)}`}
			className={CALENDAR_ROW}
		>
			{content}
		</Link>
	);
	const check = checkOff(entry.chore);
	if (!check) return link;
	return (
		<SwipeRow
			right={{ icon: CheckIcon, label: t('agenda.done'), leaves: true, onCommit: check.onDone }}
		>
			<div className="flex min-w-0 items-center gap-2">
				{link}
				<Button
					variant="outline"
					size="icon"
					className="mr-1 size-7 shrink-0 border-[1.5px] border-input"
					aria-label={check.label}
					// aria-disabled instead of disabled: otherwise the button loses focus while saving.
					aria-disabled={check.busy}
					onClick={check.onDone}
				>
					{check.busy && <Spinner aria-hidden />}
				</Button>
			</div>
		</SwipeRow>
	);
}

/** Placeholder in the shape of the rows. */
export function CalendarRowsSkeleton({ label }: { label: string }) {
	const bone = 'animate-pulse bg-muted motion-reduce:animate-none';
	return (
		<div role="status" aria-label={label} className="flex min-w-0 flex-col">
			{[0, 1, 2, 3].map((index) => (
				<div key={index} className="flex min-h-13 items-center gap-3 py-1.5">
					<span className={cn('size-10 shrink-0 rounded-lg', bone)} />
					<span className={cn('size-14 shrink-0 rounded-lg', bone)} />
					<span className="flex flex-1 flex-col gap-2">
						<span className={cn('h-4 w-3/5 rounded-full', bone)} />
						<span className={cn('h-3 w-2/5 rounded-full', bone)} />
					</span>
				</div>
			))}
		</div>
	);
}
