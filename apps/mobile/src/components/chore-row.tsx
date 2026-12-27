import { useWindowDimensions, View } from 'react-native';
import { getChoreStatus } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { choreThing } from '@/shared/things';
import { CheckCircle } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import { PersonPanel } from '~/components/lead';
import { PersonThing } from '~/components/person-thing';
import { Thing } from '~/components/thing';
import { Button, Row, RowWords, Tappable } from '~/components/ui';
import { choreWhen, rowDay } from '~/lib/chore-text';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FACE, TOUCH, useColors } from '~/lib/theme';

type ChoreRowProps = {
	chore: Chore;
	done: boolean;
	onComplete: () => void;
	/** The chore that counts now: a strip in the colour of its person, turning green when done. */
	lead?: boolean;
	/** The day already stands beside the row, so it says the rhythm instead. */
	dated?: boolean;
};

/** What is due and whose turn it is; the ring on the right completes it. */
export function ChoreRow({ chore, done, onComplete, lead = false, dated = false }: ChoreRowProps) {
	const t = useT();
	const flat = useFlat();
	const { find } = usePeople();
	const { fontScale } = useWindowDimensions();
	const assignee = find(chore.assignedMemberId);
	const overdue = getChoreStatus(chore.nextDueAt).state === 'overdue';
	const when = choreWhen(chore, dated, t);
	const detail = assignee
		? `${assignee.id === flat.memberId ? t('native.you') : assignee.name}, ${when}`
		: overdue
			? t('chores.row.freeSince', { day: rowDay(chore.nextDueAt) })
			: `${t('chores.row.free')}, ${when}`;
	const words = <RowWords title={chore.title} detail={detail} />;
	if (lead) {
		return (
			<PersonPanel
				name={assignee?.name ?? null}
				done={done}
				style={{
					paddingHorizontal: 10,
					paddingVertical: 8,
					minHeight: 60,
					justifyContent: 'center',
				}}
			>
				<View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
					<View
						style={{
							flex: 1,
							// Large text needs the line for itself; the button moves below it.
							flexBasis: 160 * fontScale,
							flexDirection: 'row',
							alignItems: 'center',
							gap: 12,
							minWidth: 0,
						}}
					>
						<View
							style={{
								width: FACE.row,
								height: FACE.row,
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							<Thing thing={choreThing(chore.title, locale)} box={FACE.row} />
						</View>
						{words}
					</View>
					<DoneButton chore={chore} onPress={onComplete} />
				</View>
			</PersonPanel>
		);
	}
	return (
		<Row>
			<PersonThing things={[choreThing(chore.title, locale)]} name={assignee?.name} done={done} />
			{words}
			<CompleteRing chore={chore} done={done} onPress={onComplete} />
		</Row>
	);
}

function useCompleteLabel(chore: Chore) {
	const t = useT();
	const { action } = getChoreStatus(chore.nextDueAt);
	return t(`chores.completeDialog.trigger.${action}`, { title: chore.title });
}

function DoneButton({ chore, onPress }: { chore: Chore; onPress: () => void }) {
	const t = useT();
	const colors = useColors();
	const label = useCompleteLabel(chore);
	return (
		<Button
			label={t('chores.row.done')}
			accessibilityLabel={label}
			onPress={onPress}
			leading={<Glyph name="check" size={16} color={colors.primaryForeground} strokeWidth={3} />}
		/>
	);
}

function CompleteRing({
	chore,
	done,
	onPress,
}: {
	chore: Chore;
	done: boolean;
	onPress: () => void;
}) {
	const label = useCompleteLabel(chore);
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ busy: done, disabled: done }}
			disabled={done}
			onPress={onPress}
			style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
		>
			<CheckCircle checked={done} />
		</Tappable>
	);
}
