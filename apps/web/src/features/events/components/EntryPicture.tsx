import { CalendarIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { memberTint } from '@/components/wg/MemberAvatar';
import type { CalendarEntry } from '@/features/events/components/calendar-entries';
import { choreThing, eventThing } from '@/shared/things';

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
export function EntryPicture({
	entry,
	size,
	person,
}: {
	entry: CalendarEntry;
	size: number;
	/** Whose turn a chore is; it wears that colour, as in the plan. */
	person?: string | undefined;
}) {
	const chore = entry.kind === 'chore' ? entry.chore : null;
	return (
		<span
			aria-hidden
			className="flex shrink-0 items-center justify-center bg-secondary"
			style={{
				...(person ? memberTint(person) : {}),
				width: size,
				height: size,
				borderRadius: chore ? size : Math.round(size * 0.29),
			}}
		>
			{chore ? (
				<ThingPhoto thing={choreThing(chore.title)} box={size * 0.72} />
			) : (
				entry.kind === 'event' && <EventPicture title={entry.occurrence.title} size={size * 0.8} />
			)}
		</span>
	);
}
