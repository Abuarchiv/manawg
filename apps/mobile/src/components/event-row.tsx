import { useRouter } from 'expo-router';
import { recurrenceLabel } from '@/features/events/components/recurrence-label';
import { formatEventTimeOfDay, formatEventTimeRange } from '@/features/events/events';
import { eventThing } from '@/shared/things';
import { ThingTile } from '~/components/thing';
import { Row, RowWords } from '~/components/ui';
import type { EventDate } from '~/lib/event-dates';
import { locale, useT } from '~/lib/i18n';
import { FACE } from '~/lib/theme';

/** An event on one of its dates, a tap opens it. The day stands beside the row or above it. */
export function EventRow({
	date,
	day,
}: {
	date: EventDate;
	/** The day it stands on, as `YYYY-MM-DD`; what began before it names its start too. */
	day: string;
}) {
	const t = useT();
	const router = useRouter();
	const { title, startsAt, allDay, location, recurring, rule } = date;
	const running = !allDay && new Date(startsAt) < new Date(`${day}T00:00`);
	const detail = [
		t((running ? formatEventTimeRange : formatEventTimeOfDay)(date, locale)),
		location,
		recurring && t(recurrenceLabel(rule)).toLocaleLowerCase(locale),
	]
		.filter(Boolean)
		.join(', ');
	return (
		<Row
			onPress={() =>
				router.navigate({ pathname: '/event/[id]', params: { id: date.eventId, start: startsAt } })
			}
		>
			<ThingTile thing={eventThing(title, locale)} size={FACE.row} glyph="calendar" />
			<RowWords title={title} detail={detail} />
		</Row>
	);
}
