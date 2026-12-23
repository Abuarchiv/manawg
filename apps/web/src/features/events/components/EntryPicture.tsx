import { CalendarIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import type { CalendarEntry } from '@/features/events/components/calendar-entries';
import { choreThing, eventThing } from '@/shared/things';

/** Ground of the one large card and the sheets about an event. */
export const EVENT_GROUND = 'bg-post-expense text-[#17181a] dark:text-foreground';

/** The photo of an entry; undefined for an event that has none. */
export const entryPhoto = (entry: CalendarEntry) =>
	entry.kind === 'chore' ? choreThing(entry.chore.title) : eventThing(entry.occurrence.title);

/** What an event is about in a row or tile: its photo, else a neutral calendar sign. */
export function EventPicture({ title, size }: { title: string; size: number }) {
	const thing = eventThing(title);
	return thing ? (
		<ThingPhoto thing={thing} box={size} />
	) : (
		<CalendarIcon style={{ width: size * 0.48, height: size * 0.48 }} aria-hidden />
	);
}

/**
 * Picture of an entry: the thing it is about, on the same quiet ground as in every list.
 */
export function EntryPicture({ entry, size }: { entry: CalendarEntry; size: number }) {
	const chore = entry.kind === 'chore' ? entry.chore : null;
	return (
		<span
			aria-hidden
			className="flex shrink-0 items-center justify-center bg-secondary"
			style={{ width: size, height: size, borderRadius: Math.round(size * 0.29) }}
		>
			{chore ? (
				<ThingPhoto thing={choreThing(chore.title)} box={size * 0.8} />
			) : (
				entry.kind === 'event' && <EventPicture title={entry.occurrence.title} size={size * 0.8} />
			)}
		</span>
	);
}
