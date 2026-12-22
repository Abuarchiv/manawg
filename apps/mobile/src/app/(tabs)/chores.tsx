import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { ChoreSuggestions } from '~/components/chore-form';
import { ChoreRow, LaterChoreRow } from '~/components/chore-row';
import { Moving } from '~/components/motion';
import { EmptyState, Screen, Section } from '~/components/screen';
import { ChoresSkeleton } from '~/components/skeleton';
import { AddButton, Avatar, Button, Card, Typography } from '~/components/ui';
import { groupChores } from '~/lib/chore-text';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useChores, useMembers } from '~/lib/queries';
import { GUTTER, useColors } from '~/lib/theme';
import { useCompleteChore } from '~/lib/use-complete-chore';

export default function Chores() {
	const t = useT();
	const router = useRouter();
	const chores = useChores();
	const members = useMembers();
	const { complete, doneIds } = useCompleteChore();
	const groups = groupChores(chores.data?.chores ?? []);

	return (
		<Screen
			title={t('shell.nav.cleaning')}
			action={
				groups.length > 0 ? (
					<AddButton label={t('chores.page.add')} onPress={() => router.push('/new-chore')} />
				) : null
			}
			queries={[chores, members]}
			loadError={{ key: 'chores.load.plan' }}
			skeleton={<ChoresSkeleton />}
		>
			{() => {
				if (groups.length === 0) {
					return (
						<EmptyState title={t('native.noChores')} hint={t('native.choreEmptyHint')}>
							<View style={{ gap: 24 }}>
								<ChoreSuggestions
									onPick={(title) => router.push({ pathname: '/new-chore', params: { title } })}
								/>
								<Button label={t('native.newChore')} onPress={() => router.push('/new-chore')} />
							</View>
						</EmptyState>
					);
				}
				return (
					<LayoutAnimationConfig skipEntering>
						{groups.map((group) => (
							<Moving key={group.key}>
								<Section title={t(group.key)}>
									<Card>
										{group.chores.map((chore, index) => {
											const row = {
												chore,
												first: index === 0,
												done: doneIds.has(chore.id),
												onComplete: () => void complete(chore),
											};
											return (
												<Moving key={chore.id}>
													{group.key === 'chores.groups.later' ? (
														<LaterChoreRow {...row} />
													) : (
														<ChoreRow {...row} showCadence />
													)}
												</Moving>
											);
										})}
									</Card>
								</Section>
							</Moving>
						))}
						<Moving key="month">
							<MonthDone counts={chores.data?.monthCompletions ?? {}} />
						</Moving>
					</LayoutAnimationConfig>
				);
			}}
		</Screen>
	);
}

/** Who did how much this month, in the order of the flat and not as a ranking. */
function MonthDone({ counts }: { counts: Record<string, number> }) {
	const t = useT();
	const colors = useColors();
	const { people } = usePeople();
	const active = people.filter((person) => person.active);
	const most = Math.max(...active.map((person) => counts[person.id] ?? 0), 0);
	if (most === 0) return null;
	return (
		<Section title={t('native.doneThisMonth')}>
			<Card style={{ padding: GUTTER, gap: 14 }}>
				{active.map((person) => {
					const count = counts[person.id] ?? 0;
					return (
						<View
							key={person.id}
							accessible
							accessibilityLabel={`${person.name}, ${count}`}
							style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
						>
							<Avatar name={person.name} color={person.color} size={32} />
							<View style={{ flex: 1, height: 12, borderRadius: 6, backgroundColor: colors.muted }}>
								<View
									style={{
										width: `${(count / most) * 100}%`,
										height: 12,
										borderRadius: 6,
										backgroundColor: person.color,
									}}
								/>
							</View>
							<Typography variant="amount" style={{ minWidth: 24, textAlign: 'right' }}>
								{count}
							</Typography>
						</View>
					);
				})}
			</Card>
		</Section>
	);
}
