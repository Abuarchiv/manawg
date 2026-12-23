import { CalendarIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { PersonThing } from '@/components/wg/PersonThing';
import { useWg } from '@/components/wg/WgContextProvider';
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

/** Picture of an entry: its thing, and for a chore the face of whoever has it. */
export function EntryPicture({ entry, size }: { entry: CalendarEntry; size: number }) {
	const { members } = useWg();
	if (entry.kind === 'chore') {
		const { title, assignedMemberId } = entry.chore;
		return (
			<PersonThing
				things={[choreThing(title)]}
				name={size < 40 ? undefined : members.find(({ id }) => id === assignedMemberId)?.name}
				size={size}
			/>
		);
	}
	return (
		<span
			aria-hidden
			className="flex shrink-0 items-center justify-center rounded-[0.875rem] bg-secondary"
			style={{ width: size, height: size }}
		>
			{entry.kind === 'event' && <EventPicture title={entry.occurrence.title} size={size * 0.8} />}
		</span>
	);
}
