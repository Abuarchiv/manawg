import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, LayoutAnimationConfig, LinearTransition } from 'react-native-reanimated';
import { getTodayImportantItems } from '@/composition/dashboard-today';
import { ChoreRow } from '~/components/chore-row';
import { FirstSteps } from '~/components/first-steps';
import { ActivityRow, NoticeRow } from '~/components/home-rows';
import { BalanceTile, ShoppingTile } from '~/components/home-tiles';
import { Moving } from '~/components/motion';
import { Screen, Section } from '~/components/screen';
import { HomeSkeleton } from '~/components/skeleton';
import { Avatar, Card, Tappable, Typography } from '~/components/ui';
import { choresOfDay, dayTitle, WeekStrip } from '~/components/week-strip';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useChores, useDashboard, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { GUTTER, TOUCH } from '~/lib/theme';
import { useCompleteChore } from '~/lib/use-complete-chore';

const NEWS_LIMIT = 4;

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
			skeleton={<HomeSkeleton />}
			action={
				<Tappable
					accessibilityRole="button"
					accessibilityLabel={t('shell.header.settingsLabel')}
					onPress={() => router.push('/account')}
					style={{ width: TOUCH, height: TOUCH, alignItems: 'flex-end', justifyContent: 'center' }}
				>
					<Avatar name={find(flat.memberId)?.name ?? ''} color={colorOf(flat.memberId)} size={38} />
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
				const fresh = plan.length === 0 && day === 0;
				const money = (data.balances ?? []).some(({ balanceCents }) => balanceCents !== 0);
				const noticeRow = (item: (typeof notices)[number], index: number) => {
					const absence = data.absentMembers?.find(({ id }) => id && id === item.entityId);
					return (
						<NoticeRow
							key={`${item.kind}:${item.entityId ?? index}`}
							item={item}
							memberId={absence?.memberId}
							until={absence?.endDate}
							first={fresh && index === 0}
						/>
					);
				};
				return (
					<>
						<View style={{ gap: 16 }}>
							<WeekStrip chores={plan} selected={day} onSelect={setDay} />
							{fresh ? (
								<FirstSteps alone={people.filter((person) => person.active).length < 2} />
							) : (
								<Animated.View layout={LinearTransition.duration(220)}>
									<Card>
										<Animated.View key={day} entering={FadeIn.duration(140)}>
											<LayoutAnimationConfig skipEntering>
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
														<Moving key={chore.id}>
															<ChoreRow
																chore={chore}
																first={index === 0}
																done={doneIds.has(chore.id)}
																onComplete={() => void complete(chore)}
															/>
														</Moving>
													))
												)}
												{day === 0 ? notices.map(noticeRow) : null}
											</LayoutAnimationConfig>
										</Animated.View>
									</Card>
								</Animated.View>
							)}
						</View>
						{fresh && notices.length > 0 ? <Card>{notices.map(noticeRow)}</Card> : null}
						{fresh && !money && data.openShoppingCount === 0 ? null : (
							<View style={{ flexDirection: 'row', gap: 12 }}>
								<ShoppingTile count={data.openShoppingCount} names={data.openShoppingTop} />
								<BalanceTile balances={data.balances ?? []} />
							</View>
						)}
						{news.length > 0 ? (
							<Section title={t('home.news.heading')}>
								<View style={{ gap: 16 }}>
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
