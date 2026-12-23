import { CalendarDays } from 'lucide-react';
import { ThingPhoto } from '@/components/ui/thing';
import { initials, memberTint } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { CalendarEntry } from '@/features/events/components/calendar-entries';
import { cn } from '@/shared/lib/cn';
import { choreThing, eventThing } from '@/shared/things';

/** Blue ground of everything that is an event of the flat, deep at night. */
export const EVENT_GROUND = 'bg-[#7cc2ff] text-[#0a2540] dark:bg-[#244a75] dark:text-[#eaf3ff]';

/** The photo of an entry; undefined for an event that has none. */
export const entryPhoto = (entry: CalendarEntry) =>
	entry.kind === 'chore' ? choreThing(entry.chore.title) : eventThing(entry.occurrence.title);

/** What an event is about in a row or tile: its photo, else a neutral calendar sign. */
export function EventPicture({ title, size }: { title: string; size: number }) {
	const thing = eventThing(title);
	return thing ? (
		<ThingPhoto thing={thing} box={size} />
	) : (
		<CalendarDays
			style={{ width: size * 0.48, height: size * 0.48 }}
			strokeWidth={1.9}
			aria-hidden
		/>
	);
}

/**
 * Round picture of an entry: the thing it is about, a little larger than its ground. A chore lies on
 * the colour of whoever does it, an event on the blue of all events.
 */
export function EntryPicture({
	entry,
	size,
	named = false,
}: {
	entry: CalendarEntry;
	size: number;
	/** Adds the initial of the person at the edge. */
	named?: boolean;
}) {
	const { members } = useWg();
	const chore = entry.kind === 'chore' ? entry.chore : null;
	const member = members.find((candidate) => candidate.id === chore?.assignedMemberId);
	return (
		<span
			aria-hidden
			className={cn(
				'relative flex shrink-0 items-center justify-center rounded-full',
				chore ? 'bg-secondary' : EVENT_GROUND,
			)}
			style={{ width: size, height: size, ...(member && memberTint(member.name)) }}
		>
			{chore ? (
				<ThingPhoto thing={choreThing(chore.title)} box={size} />
			) : (
				entry.kind === 'event' && <EventPicture title={entry.occurrence.title} size={size} />
			)}
			{named && member && (
				<span
					className="absolute -right-1 -bottom-0.5 flex size-[22px] items-center justify-center rounded-full border-2 border-background text-[12px] font-bold"
					style={memberTint(member.name)}
				>
					{initials(member.name, 1)}
				</span>
			)}
		</span>
	);
}
