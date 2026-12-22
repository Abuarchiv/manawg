import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { getTodayImportantItems, type TodayImportantKind } from '@/composition/dashboard-today';
import { formatEuroCents } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import { EmptyState, Screen, Section } from '~/components/screen';
import { Avatar, Card, Icon, Row, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { useDashboard } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { TOUCH } from '~/lib/theme';

const TARGETS = {
	chore: '/chores',
	absence: '/chores',
	shopping: '/shopping',
	debt: '/expenses',
	recurring: '/expenses',
} as const satisfies Partial<Record<TodayImportantKind, string>>;

const ICONS = {
	chore: { ios: 'checklist', android: 'checklist', web: 'checklist' },
	absence: { ios: 'airplane', android: 'flight', web: 'flight' },
	shopping: { ios: 'cart', android: 'shopping_cart', web: 'shopping_cart' },
	debt: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
	recurring: { ios: 'calendar', android: 'event_repeat', web: 'event_repeat' },
	announcement: { ios: 'pin', android: 'push_pin', web: 'push_pin' },
} as const;

export default function Home() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const dashboard = useDashboard();

	return (
		<Screen
			title={flat.name}
			queries={[dashboard]}
			loadError={{ key: 'home.loadError.lead' }}
			action={
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t('shell.header.settingsLabel')}
					onPress={() => router.push('/account')}
					style={{
						width: TOUCH,
						height: TOUCH,
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					<Icon
						name={{ ios: 'person.crop.circle', android: 'account_circle', web: 'account_circle' }}
						size={26}
					/>
				</Pressable>
			}
		>
			{() => {
				const data = dashboard.data;
				if (!data) return null;
				const items = getTodayImportantItems({
					...data,
					shareCode: flat.code,
					currentMemberId: flat.memberId,
					locale,
				});
				return (
					<>
						<Section title={t('home.forYou.heading')}>
							{items.length === 0 ? (
								<EmptyState title={t('home.forYou.allDone')} />
							) : (
								<Card>
									{items.map((item, index) => {
										const target = item.kind === 'announcement' ? null : TARGETS[item.kind];
										return (
											<Pressable
												key={`${item.kind}:${item.entityId ?? index}`}
												accessibilityRole={target ? 'button' : 'text'}
												disabled={!target}
												onPress={() => target && router.navigate(target)}
											>
												<Row first={index === 0}>
													<Icon name={ICONS[item.kind]} color="mutedForeground" />
													<Typography style={{ flex: 1 }}>
														{typeof item.title === 'string' ? item.title : t(item.title)}
														{'\n'}
														<Typography
															variant="meta"
															color={item.tone === 'danger' ? 'destructiveText' : 'mutedForeground'}
														>
															{typeof item.detail === 'string' ? item.detail : t(item.detail)}
														</Typography>
													</Typography>
													{item.amountCents === undefined ? null : (
														<Typography variant="amount">
															{formatEuroCents(item.amountCents, item.currency, {
																signed: true,
																locale,
															})}
														</Typography>
													)}
												</Row>
											</Pressable>
										);
									})}
								</Card>
							)}
						</Section>
						{data.activity.length > 0 ? (
							<Section title={t('home.news.heading')}>
								<Card>
									{data.activity.map((entry, index) => {
										const own = entry.memberId === flat.memberId;
										const who = own ? t('activity.feed.you') : entry.memberName;
										return (
											<Row key={`${entry.timestamp}:${entry.text}`} first={index === 0}>
												<Avatar name={entry.memberName} />
												<Typography style={{ flex: 1 }} variant="meta">
													{entry.sentence ? (
														<Typography variant="meta" style={{ fontWeight: '600' }}>
															{`${who} `}
														</Typography>
													) : null}
													{`${own ? (entry.selfText ?? entry.text) : entry.text}\n`}
													<Typography variant="meta" color="mutedForeground">
														{entry.sentence ? '' : `${who} · `}
														{t(relativeTimeMessage(entry.timestamp, Date.now(), locale))}
													</Typography>
												</Typography>
												{entry.amountCents === undefined ? null : (
													<Typography variant="amount">
														{formatEuroCents(entry.amountCents, entry.currency ?? 'EUR', {
															locale,
														})}
													</Typography>
												)}
											</Row>
										);
									})}
								</Card>
							</Section>
						) : null}
					</>
				);
			}}
		</Screen>
	);
}
