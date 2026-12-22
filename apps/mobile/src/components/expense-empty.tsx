import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Glyph } from '~/components/glyph';
import { EmptyState } from '~/components/screen';
import { Button, Tappable, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { expenseGlyph, guessCategory } from '~/lib/item-glyph';
import { TOUCH, useColors } from '~/lib/theme';

/** The first expense: start from a common one or from an empty form. */
export function NoExpenses() {
	const t = useT();
	const colors = useColors();
	const router = useRouter();
	return (
		<EmptyState title={t('expenses.history.emptyTitle')} hint={t('native.expenseEmptyHint')}>
			<View style={{ gap: 24 }}>
				<View style={styles.chips}>
					{t('native.expenseSuggestions')
						.split(', ')
						.map((name) => (
							<Tappable
								key={name}
								accessibilityRole="button"
								accessibilityLabel={`${t('expenses.page.add')}: ${name}`}
								onPress={() =>
									router.push({ pathname: '/new-expense', params: { description: name } })
								}
								style={[styles.chip, { backgroundColor: colors.card }]}
							>
								<Glyph
									name={expenseGlyph(name, guessCategory(name))}
									size={18}
									color={colors.foreground}
								/>
								<Typography variant="strong">{name}</Typography>
							</Tappable>
						))}
				</View>
				<Button label={t('expenses.page.add')} onPress={() => router.push('/new-expense')} />
			</View>
		</EmptyState>
	);
}

const styles = StyleSheet.create({
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	chip: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		minHeight: TOUCH,
		paddingHorizontal: 16,
		borderRadius: TOUCH / 2,
	},
});
