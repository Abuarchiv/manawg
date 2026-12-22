import { View } from 'react-native';
import { getChoreStatus } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { CheckCircle } from '~/components/check-circle';
import { DISC_INSET, Disc, Row, Tappable, Typography } from '~/components/ui';
import { cadenceText, choreDueText } from '~/lib/chore-text';
import { useT } from '~/lib/i18n';
import { choreGlyph } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FONT, TOUCH } from '~/lib/theme';

/** What is due, whose turn it is and when; the ring on the right completes it. */
export function ChoreRow({
	chore,
	first,
	done,
	showCadence = false,
	onComplete,
}: {
	chore: Chore;
	first: boolean;
	done: boolean;
	showCadence?: boolean;
	onComplete: () => void;
}) {
	const t = useT();
	const flat = useFlat();
	const { find, colorOf } = usePeople();
	const status = getChoreStatus(chore.nextDueAt);
	const overdue = status.state === 'overdue';
	const assignee = find(chore.assignedMemberId);
	const own = assignee?.id === flat.memberId;
	const who = own ? t('home.agenda.you') : (assignee?.name ?? t('chores.shared.nobody'));
	return (
		<Row first={first} inset={DISC_INSET} style={{ paddingRight: 8 }}>
			<Disc glyph={choreGlyph(chore.title)} color={colorOf(chore.assignedMemberId)} />
			<View style={{ flex: 1 }}>
				<Typography variant="strong">{chore.title}</Typography>
				<Typography variant="meta" color="mutedForeground">
					<Typography variant="meta" style={{ fontFamily: FONT.semibold }}>
						{who}
					</Typography>
					{' · '}
					<Typography variant="meta" color={overdue ? 'destructiveText' : 'mutedForeground'}>
						{choreDueText(chore.nextDueAt, t)}
					</Typography>
					{showCadence ? ` · ${cadenceText(chore, t)}` : null}
				</Typography>
			</View>
			<Tappable
				accessibilityRole="button"
				accessibilityLabel={t(`chores.completeDialog.trigger.${status.action}`, {
					title: chore.title,
				})}
				accessibilityState={{ busy: done }}
				disabled={done}
				onPress={onComplete}
				style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
			>
				<CheckCircle checked={done} strong={own} color={colorOf(flat.memberId)} />
			</Tappable>
		</Row>
	);
}
