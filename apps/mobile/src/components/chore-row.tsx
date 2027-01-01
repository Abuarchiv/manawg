import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { type StyleProp, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { getChoreStatus, needsSomeone } from '@/features/chores/chore-status';
import type { Chore, PlanChore } from '@/features/chores/components/chore-types';
import { choreThing } from '@/shared/things';
import { CheckCircle } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import { PersonPanel } from '~/components/lead';
import { PersonThing } from '~/components/person-thing';
import { TakeOverButton, useBesideTakeOver } from '~/components/take-over';
import { Thing } from '~/components/thing';
import { Button, Row, RowWords, Tappable } from '~/components/ui';
import { choreWhen, rowDue } from '~/lib/chore-text';
import { locale, useT } from '~/lib/i18n';
import { type Person, usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { FACE, TOUCH, useColors } from '~/lib/theme';
import { useToday } from '~/lib/use-today';

type ChoreRowProps = {
	chore: PlanChore;
	done: boolean;
	onComplete: () => void;
	/** The chore that counts now: a strip in the colour of its person, turning green when done. */
	lead?: boolean;
	/** The day already stands beside the row, so it says the rhythm instead. */
	dated?: boolean;
};

/** Whose turn it is, and whether they are away then. */
export function nameOnChore(
	{ assigneeAbsent }: PlanChore,
	{ id, name }: Person,
	you: string,
	t: ReturnType<typeof useT>,
): string {
	if (id === you) return t('native.you');
	return assigneeAbsent ? t('chores.row.assigneeAwayShort', { name }) : name;
}

/**
 * What is due and whose turn it is, a tap opens it; the ring on the right completes it. A chore
 * nobody is on, or one a flatmate left waiting, asks for somebody instead.
 */
export function ChoreRow({ chore, done, onComplete, lead = false, dated = false }: ChoreRowProps) {
	const t = useT();
	const flat = useFlat();
	const { find } = usePeople();
	const { fontScale } = useWindowDimensions();
	const besideTakeOver = useBesideTakeOver();
	const today = useToday();
	const assignee = find(chore.assignedMemberId);
	const overdue = getChoreStatus(chore.nextDueAt, flat.timeZone, today).state === 'overdue';
	const when = choreWhen(chore, dated, t, flat.timeZone, today);
	const detail = assignee
		? `${nameOnChore(chore, assignee, flat.memberId, t)}, ${when}`
		: overdue
			? t('chores.row.freeSince', rowDue(chore.nextDueAt, flat.timeZone, today))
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
							minWidth: 0,
						}}
					>
						<OpenChore id={chore.id} disabled={done}>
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
						</OpenChore>
					</View>
					<DoneButton chore={chore} onPress={onComplete} />
				</View>
			</PersonPanel>
		);
	}
	const open = !done && needsSomeone(chore, flat.memberId, flat.timeZone, today);
	return (
		<Row style={open && { flexWrap: 'wrap' }}>
			<OpenChore id={chore.id} disabled={done} style={open && besideTakeOver}>
				<PersonThing things={[choreThing(chore.title, locale)]} name={assignee?.name} done={done} />
				{words}
			</OpenChore>
			{open ? (
				<TakeOverButton chore={chore} />
			) : (
				<CompleteRing chore={chore} done={done} onPress={onComplete} />
			)}
		</Row>
	);
}

/** A round that is done or only expected: it opens the chore, and there is nothing to tick. */
export function QuietChoreRow({
	chore,
	person,
	detail,
	done = false,
}: {
	chore: Chore;
	/** Whose face stands on the picture. */
	person?: string | null;
	detail: string;
	done?: boolean;
}) {
	return (
		<Row>
			<OpenChore id={chore.id} disabled={false}>
				<PersonThing things={[choreThing(chore.title, locale)]} name={person ?? undefined} />
				<RowWords title={chore.title} detail={detail} />
			</OpenChore>
			{done ? (
				<View
					style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
				>
					<CheckCircle checked />
				</View>
			) : null}
		</Row>
	);
}

/** Picture and words of the row lead to the chore; the ring beside them stays a target of its own. */
function OpenChore({
	id,
	disabled,
	style,
	children,
}: {
	id: string;
	disabled: boolean;
	style?: StyleProp<ViewStyle>;
	children: ReactNode;
}) {
	const router = useRouter();
	return (
		<Tappable
			accessibilityRole="button"
			disabled={disabled}
			onPress={() => router.navigate({ pathname: '/chore/[id]', params: { id } })}
			scale={0.98}
			style={[
				{
					flex: 1,
					minWidth: 0,
					minHeight: TOUCH,
					flexDirection: 'row',
					alignItems: 'center',
					gap: 12,
				},
				style,
			]}
		>
			{children}
		</Tappable>
	);
}

function useCompleteLabel(chore: Chore) {
	const t = useT();
	const flat = useFlat();
	const { action } = getChoreStatus(chore.nextDueAt, flat.timeZone, useToday());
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
