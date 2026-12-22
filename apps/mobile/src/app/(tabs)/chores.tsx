import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';
import { ChoreRow } from '~/components/chore-row';
import { EmptyState, Screen, Section } from '~/components/screen';
import { Avatar, Button, Card, Typography } from '~/components/ui';
import { groupChores } from '~/lib/chore-text';
import { API_URL } from '~/lib/config';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useChores, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { GUTTER, useColors } from '~/lib/theme';
import { useCompleteChore } from '~/lib/use-complete-chore';

export default function Chores() {
	const t = useT();
	const flat = useFlat();
	const chores = useChores();
	const members = useMembers();
	const { complete, doneIds } = useCompleteChore();

	return (
		<Screen
			title={t('shell.nav.cleaning')}
			queries={[chores, members]}
			loadError={{ key: 'chores.load.plan' }}
		>
			{() => {
				const groups = groupChores(chores.data?.chores ?? []);
				if (groups.length === 0) {
					return (
						<EmptyState title={t('native.noChores')} hint={t('native.noChoresHint')}>
							<Button
								label={t('native.planChores')}
								onPress={() =>
									void WebBrowser.openBrowserAsync(`${API_URL}/wg/${flat.code}/chores`)
								}
							/>
						</EmptyState>
					);
				}
				return (
					<>
						{groups.map((group) => (
							<Section key={group.key} title={t(group.key)}>
								<Card>
									{group.chores.map((chore, index) => (
										<ChoreRow
											key={chore.id}
											chore={chore}
											first={index === 0}
											done={doneIds.has(chore.id)}
											showCadence
											onComplete={() => void complete(chore)}
										/>
									))}
								</Card>
							</Section>
						))}
						<MonthDone counts={chores.data?.monthCompletions ?? {}} />
					</>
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
