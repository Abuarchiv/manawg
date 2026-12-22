import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { getTodayImportantItems } from '@/composition/dashboard-today';
import { ChoreRow } from '~/components/chore-row';
import { FirstSteps } from '~/components/first-steps';
import { ActivityRow, NoticeRow } from '~/components/home-rows';
import { BalanceTile, ShoppingTile } from '~/components/home-tiles';
import { Screen, Section } from '~/components/screen';
import { Avatar, Card, Tappable, Typography } from '~/components/ui';
import { choresOfDay, dayTitle, WeekStrip } from '~/components/week-strip';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useChores, useDashboard, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { GUTTER, TOUCH } from '~/lib/theme';
import { useCompleteChore } from '~/lib/use-complete-chore';

const NEWS_LIMIT = 5;

export default function Home() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const dashboard = useDashboard();
	const chores = useChores();
	const members = useMembers();
	const { people, find, colorOf } = usePeople();
	const { complete, doneIds } = useCompleteChore();
	const [day, setDay] = useState(0);

	return (
		<Screen
			title={flat.name}
			queries={[dashboard, chores, members]}
			loadError={{ key: 'home.loadError.lead' }}
			action={
				<Tappable
					accessibilityRole="button"
					accessibilityLabel={t('shell.header.settingsLabel')}
					onPress={() => router.push('/account')}
					style={{ width: TOUCH, height: TOUCH, alignItems: 'flex-end', justifyContent: 'center' }}
				>
					<Avatar
						name={find(flat.memberId)?.name ?? '…'}
						color={colorOf(flat.memberId)}
						size={38}
					/>
				</Tappable>
			}
		>
			{() => {
				const data = dashboard.data;
				if (!data) return null;
				const plan = chores.data?.chores ?? [];
				const due = choresOfDay(plan, day);
				// Chores, shopping and balance have their own place on this screen.
				const notices = getTodayImportantItems({
					...data,
					shareCode: flat.code,
					currentMemberId: flat.memberId,
					locale,
				}).filter(({ kind }) => !['chore', 'shopping', 'debt'].includes(kind));
				const absenceShown = notices.some(({ kind }) => kind === 'absence');
				const news = data.activity.filter(({ kind }) => kind !== 'absence' || !absenceShown);
				return (
					<>
						<View style={{ gap: 16 }}>
							<WeekStrip chores={plan} selected={day} onSelect={setDay} />
							{plan.length === 0 && day === 0 ? (
								<FirstSteps alone={people.filter((person) => person.active).length < 2} />
							) : (
								<Card>
									{day === 0 ? null : (
										<Typography
											variant="meta"
											color="mutedForeground"
											style={{ paddingHorizontal: GUTTER, paddingTop: 14 }}
										>
											{dayTitle(day)}
										</Typography>
									)}
									{due.length === 0 ? (
										<Typography
											color="mutedForeground"
											style={{ paddingHorizontal: GUTTER, paddingVertical: 20 }}
										>
											{t(day === 0 ? 'native.freeToday' : 'native.freeDay')}
										</Typography>
									) : (
										due.map((chore, index) => (
											<ChoreRow
												key={chore.id}
												chore={chore}
												first={index === 0}
												done={doneIds.has(chore.id)}
												onComplete={() => void complete(chore)}
											/>
										))
									)}
									{day === 0
										? notices.map((item, index) => (
												<NoticeRow
													key={`${item.kind}:${item.entityId ?? index}`}
													item={item}
													memberId={
														data.absentMembers?.find(({ id }) => id && id === item.entityId)
															?.memberId
													}
												/>
											))
										: null}
								</Card>
							)}
						</View>
						<View style={{ flexDirection: 'row', gap: 12 }}>
							<ShoppingTile count={data.openShoppingCount} names={data.openShoppingTop} />
							<BalanceTile balances={data.balances ?? []} />
						</View>
						{news.length > 0 ? (
							<Section title={t('home.news.heading')}>
								<View style={{ gap: 14, paddingTop: 2 }}>
									{news.slice(0, NEWS_LIMIT).map((entry) => (
										<ActivityRow key={`${entry.timestamp}:${entry.text}`} entry={entry} />
									))}
								</View>
							</Section>
						) : null}
					</>
				);
			}}
		</Screen>
	);
}
