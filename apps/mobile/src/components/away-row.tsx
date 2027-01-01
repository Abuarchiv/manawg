import { useRouter } from 'expo-router';
import type { AbsenceInput } from '@/features/chores/absence';
import { OpenRow } from '~/components/section-head';
import { MemberAvatar, Row, RowWords } from '~/components/ui';
import { shortDay, shortRange } from '~/lib/day-label';
import { useT } from '~/lib/i18n';
import { useAbsences } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE } from '~/lib/theme';

/** Who is away next, below the plan; a tap opens everybody who is and the way to enter it. */
export function AwayRow() {
	const t = useT();
	const router = useRouter();
	const { timeZone } = useFlat();
	const [first, ...rest] = useAbsences().data?.absences ?? [];
	// With more than one the dates do not fit beside the title.
	const when =
		rest.length > 0
			? t('chores.absence.more', { count: rest.length })
			: first && `, ${shortRange(first.startDate, first.endDate, timeZone)}`;
	return (
		<OpenRow
			title={t('chores.absence.title')}
			aside={first && `${first.memberName}${when}`}
			onPress={() => router.navigate('/absences')}
		/>
	);
}

/** On a day of the calendar: who is away and until when. */
export function AwayOnDay({ absence }: { absence: AbsenceInput }) {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const { memberId, memberName: name, endDate } = absence;
	return (
		<Row onPress={() => router.navigate('/absences')}>
			<MemberAvatar name={name} size={FACE.row} />
			<RowWords
				title={t('native.away', { self: memberId === flat.memberId ? 'yes' : 'no', name })}
				detail={t('events.time.until', { when: shortDay(endDate, flat.timeZone) })}
			/>
		</Row>
	);
}
