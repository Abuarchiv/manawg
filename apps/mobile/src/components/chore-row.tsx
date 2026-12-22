import { View } from 'react-native';
import { getChoreStatus } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { CheckCircle } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import { DISC_INSET, Disc, Row, Tappable, Typography } from '~/components/ui';
import { cadenceText, choreDueText } from '~/lib/chore-text';
import { shortDay } from '~/lib/day-label';
import { useT } from '~/lib/i18n';
import { choreGlyph } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FONT, GUTTER, TOUCH, useColors } from '~/lib/theme';

type ChoreRowProps = {
	chore: Chore;
	first: boolean;
	done: boolean;
	onComplete: () => void;
};

function useAssignee(chore: Chore) {
	const t = useT();
	const flat = useFlat();
	const { find } = usePeople();
	const assignee = find(chore.assignedMemberId);
	const own = assignee?.id === flat.memberId;
	return {
		own,
		who: own ? t('home.agenda.you') : (assignee?.name ?? t('chores.shared.nobody')),
	};
}

/**
 * What is due and whose turn it is; the ring on the right completes it. Where the day is already
 * clear only a late chore says when it was due; `showCadence` adds the due day and the rhythm.
 */
export function ChoreRow({
	chore,
	first,
	done,
	showCadence = false,
	onComplete,
}: ChoreRowProps & { showCadence?: boolean }) {
	const t = useT();
	const colors = useColors();
	const { colorOf } = usePeople();
	const { own, who } = useAssignee(chore);
	const overdue = getChoreStatus(chore.nextDueAt).state === 'overdue';
	return (
		<Row first={first} inset={DISC_INSET} style={{ paddingRight: 8, gap: 4 }}>
			<Disc glyph={choreGlyph(chore.title)} color={colorOf(chore.assignedMemberId)} />
			<View style={{ flex: 1, marginLeft: 8 }}>
				<Typography variant="strong">{chore.title}</Typography>
				<View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8 }}>
					<Typography variant="meta" style={{ fontFamily: FONT.semibold }}>
						{who}
						{overdue || showCadence ? (
							<Typography variant="meta" color={overdue ? 'destructiveText' : 'mutedForeground'}>
								{` · ${choreDueText(chore.nextDueAt, t)}`}
							</Typography>
						) : null}
					</Typography>
					{showCadence ? (
						<View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
							<Glyph name="repeat" size={14} color={colors.mutedForeground} />
							<Typography variant="meta" color="mutedForeground">
								{cadenceText(chore, t)}
							</Typography>
						</View>
					) : null}
				</View>
			</View>
			<CompleteButton chore={chore} done={done} strong={own} onPress={onComplete} />
		</Row>
	);
}

/** One line for a chore that is weeks away: icon in the colour of the person, title and date. */
export function LaterChoreRow({ chore, first, done, onComplete }: ChoreRowProps) {
	const { colorOf } = usePeople();
	const { who } = useAssignee(chore);
	const date = shortDay(chore.nextDueAt);
	return (
		<Row
			first={first}
			inset={GUTTER + LATER_DISC + 12}
			style={{ minHeight: 48, paddingVertical: 2, paddingRight: 8, gap: 4 }}
		>
			<View
				accessible
				accessibilityLabel={`${chore.title}, ${who}, ${date}`}
				style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
			>
				<Disc
					glyph={choreGlyph(chore.title)}
					color={colorOf(chore.assignedMemberId)}
					size={LATER_DISC}
				/>
				<Typography numberOfLines={1} style={{ flex: 1, fontSize: 16 }}>
					{chore.title}
				</Typography>
				<Typography
					variant="meta"
					color="mutedForeground"
					style={{ fontVariant: ['tabular-nums'] }}
				>
					{date}
				</Typography>
			</View>
			<CompleteButton chore={chore} done={done} onPress={onComplete} />
		</Row>
	);
}

const LATER_DISC = 28;

function CompleteButton({
	chore,
	done,
	strong = false,
	onPress,
}: {
	chore: Chore;
	done: boolean;
	strong?: boolean;
	onPress: () => void;
}) {
	const t = useT();
	const flat = useFlat();
	const { colorOf } = usePeople();
	const { action } = getChoreStatus(chore.nextDueAt);
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={t(`chores.completeDialog.trigger.${action}`, { title: chore.title })}
			accessibilityState={{ busy: done, disabled: done }}
			disabled={done}
			onPress={onPress}
			style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
		>
			<CheckCircle checked={done} strong={strong} color={colorOf(flat.memberId)} />
		</Tappable>
	);
}
