import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { CATEGORY_THINGS } from '@/features/expenses/components/ledger/expense-picture';
import { EXPENSE_CATEGORIES } from '@/features/expenses/expense-categories';
import { QuietCard } from '~/components/lead';
import { SectionHead } from '~/components/section-head';
import { Thing } from '~/components/thing';
import { Tappable, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { FONT } from '~/lib/theme';

/** The first expense: pick what it was for, and the form opens with that category. */
export function NoExpenses() {
	const t = useT();
	const router = useRouter();
	return (
		<View style={{ gap: 20 }}>
			<QuietCard
				thing="tote"
				title={t('expenses.history.emptyTitle')}
				detail={t('expenses.history.emptyBody')}
			/>
			<View style={{ gap: 12 }}>
				<SectionHead>{t('expenses.history.emptyPick')}</SectionHead>
				<View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 12 }}>
					{EXPENSE_CATEGORIES.map((category) => (
						<Tappable
							key={category}
							accessibilityRole="button"
							accessibilityLabel={`${t('expenses.page.add')}: ${t(`expenses.categories.${category}`)}`}
							onPress={() => router.navigate({ pathname: '/new-expense', params: { category } })}
							style={{ width: '33.333%', paddingHorizontal: 4, alignItems: 'center', gap: 6 }}
						>
							<View style={{ height: 80, justifyContent: 'center' }}>
								<Thing thing={CATEGORY_THINGS[category]} box={80} />
							</View>
							<Typography variant="meta" style={{ fontFamily: FONT.semibold, textAlign: 'center' }}>
								{t(`expenses.categories.${category}`)}
							</Typography>
						</Tappable>
					))}
				</View>
			</View>
		</View>
	);
}
