import { CalendarIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { memberTint } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { CalendarEntry } from '@/features/events/components/calendar-entries';
import { cn } from '@/shared/lib/cn';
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

/** Picture of an entry: a chore on the colour of whoever has it, an event on yellow. */
export function EntryPicture({ entry, size }: { entry: CalendarEntry; size: number }) {
	const { members } = useWg();
	const chore = entry.kind === 'chore' ? entry.chore : null;
	const person = chore && members.find((member) => member.id === chore.assignedMemberId)?.name;
	return (
		<span
			aria-hidden
			className={cn(
				'flex shrink-0 items-center justify-center rounded-full',
				chore ? 'bg-secondary' : 'bg-yellow text-on-yellow',
			)}
			style={{
				...(person ? memberTint(person) : {}),
				width: size,
				height: size,
			}}
		>
			{chore ? (
				<ThingPhoto thing={choreThing(chore.title)} box={size * 0.72} />
			) : (
				entry.kind === 'event' && <EventPicture title={entry.occurrence.title} size={size * 0.74} />
			)}
		</span>
	);
}
