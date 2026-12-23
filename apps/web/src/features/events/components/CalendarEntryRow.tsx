import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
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
import { isSameDay } from '@/features/events/event-display';
import {
	type EventOccurrence,
	formatEventTimeOfDay,
	formatEventTimeRange,
} from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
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

const ROW =
	'flex min-h-15 w-full min-w-0 items-center gap-x-3 gap-y-1 rounded-xl py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]';

/** Start above end, seen from one day: a night that began yesterday only shows when it ends. */
function TimeColumn({ entry, day }: { entry: CalendarEntry; day: Date }) {
	const t = useTranslations('events.time');
	const locale = useLocale() as Locale;
	const small = (text: string) => (
		<span className="text-xs font-medium text-muted-foreground">{text}</span>
	);
	const content = (): ReactNode => {
		if (entry.kind === 'chore') return small(t('due'));
		const { startsAt, endsAt, allDay } = entry.occurrence;
		const clock = dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
		const end = endsAt ? new Date(endsAt) : null;
		const endsToday = end !== null && isSameDay(end, day);
		if (!allDay && isSameDay(new Date(startsAt), day)) {
			return (
				<>
					<span className="text-body font-semibold">{clock.format(new Date(startsAt))}</span>
					{endsToday && (
						<span className="text-meta text-muted-foreground">
							<span className="sr-only">{t('until', { when: clock.format(end) })}</span>
							<span aria-hidden>{clock.format(end)}</span>
						</span>
					)}
				</>
			);
		}
		return small(!allDay && endsToday ? t('until', { when: clock.format(end) }) : t('allDay'));
	};
	return (
		<span className="flex w-15 shrink-0 flex-col items-start @max-[14rem]:w-full @max-[14rem]:flex-row @max-[14rem]:items-baseline @max-[14rem]:gap-2">
			{content()}
		</span>
	);
}

/**
 * A chore or an event with its picture. With `day` the time gets a column of its own and the note
 * is shown; without it the time is part of the second line.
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
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { members, identity } = useWg();
	const { title } = entry.kind === 'chore' ? entry.chore : entry.occurrence;

	const member =
		entry.kind === 'chore' &&
		members.find((candidate) => candidate.id === entry.chore.assignedMemberId);

	function details(): string {
		if (entry.kind === 'chore') {
			if (!member) return t('agenda.choreBadge');
			return member.id === identity.memberId ? t('agenda.you') : member.name;
		}
		const { occurrence } = entry;
		// A span that began before today names its start day too.
		const time = () =>
			render(
				!occurrence.allDay && new Date(occurrence.startsAt) < todayStart
					? formatEventTimeRange(occurrence, locale)
					: formatEventTimeOfDay(occurrence, locale),
			);
		return [
			day ? null : time(),
			occurrence.location,
			occurrence.recurring &&
				render(recurrenceLabel(eventsById.get(occurrence.eventId)?.recurrence)).toLowerCase(),
		]
			.filter(Boolean)
			.join(', ');
	}

	const detail = details();
	const note = day && entry.kind === 'event' ? entry.occurrence.description : null;
	const rowClass = cn(ROW, day && '@max-[14rem]:flex-wrap');
	const content = (
		<>
			{day && <TimeColumn entry={entry} day={day} />}
			<EntryPicture entry={entry} size={48} person={member ? member.name : undefined} />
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
				onClick={(event) => onSelect(entry.occurrence, event.currentTarget.querySelector('img'))}
				className={rowClass}
			>
				{content}
			</button>
		);
	}
	const link = (
		<Link
			href={`${wgBaseHref}/chores?highlight=${encodeURIComponent(entry.chore.choreId)}`}
			className={rowClass}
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
					className="mr-0.5 shrink-0"
					aria-label={check.label}
					// aria-disabled instead of disabled: otherwise the button loses focus while saving.
					aria-disabled={check.busy}
					onClick={check.onDone}
				>
					{check.busy ? <Spinner aria-hidden /> : <CheckIcon aria-hidden />}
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
				<div key={index} className="flex min-h-15 items-center gap-3 py-1.5">
					<span className={cn('h-13 w-12 shrink-0 rounded-lg', bone)} />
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
