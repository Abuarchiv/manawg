import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { currencySign, formatMoney } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import type { RecurringSplit } from '@/features/expenses/expense-types';
import type { SplitMode } from '@/features/expenses/recurring-form-model';
import { Chip } from '~/components/chore-form';
import { SplitFaces } from '~/components/expense-form';
import { MemberAvatar, Row, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import type { Person } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { caret, FACE, FONT, RADIUS, TOUCH, useColors } from '~/lib/theme';

const MODES = ['equal', 'shares', 'manual'] as const;

/** Who carries which part: the same for everybody, by weight as for rooms of a different size, or amounts. */
export function RecurringSplitFields({
	mode,
	onMode,
	people,
	included,
	onToggle,
	inputs,
	onInput,
	splits,
	amountCents,
	currency,
}: {
	mode: SplitMode;
	onMode: (mode: SplitMode) => void;
	people: Person[];
	included: (id: string) => boolean;
	onToggle: (id: string) => void;
	/** What stands in the field of each person: a weight or an amount. */
	inputs: Readonly<Record<string, string>>;
	onInput: (id: string, text: string) => void;
	/** The shares this comes to; empty while they cannot be computed. */
	splits: readonly RecurringSplit[];
	amountCents: number | null;
	currency: string;
}) {
	const t = useT();
	const colors = useColors();
	const flat = useFlat();
	const cents = (id: string) =>
		splits.find((split) => split.debtorMemberId === id)?.amountCents ?? 0;
	const money = (value: number) => formatMoney(value, currency, { locale });
	const sum = people.reduce(
		(total, { id }) => total + (parseAmount(inputs[id] ?? '', currency, locale) ?? 0),
		0,
	);
	const hint =
		mode === 'shares'
			? t('expenses-recurring.split.weightHint')
			: amountCents === null
				? t('expenses-recurring.split.sumHintNoTotal')
				: t('expenses-recurring.split.sumHint', {
						sum: money(sum),
						total: money(amountCents),
						state: sum === amountCents ? 'match' : sum < amountCents ? 'short' : 'over',
						amount: money(Math.abs(amountCents - sum)),
					});
	return (
		<View style={{ gap: 12, paddingBottom: 12 }}>
			<View
				accessibilityRole="radiogroup"
				accessibilityLabel={t('expenses-recurring.split.modeLabel')}
				style={styles.chips}
			>
				{MODES.map((value) => (
					<Chip
						key={value}
						label={t(`expenses-recurring.split.${value}`)}
						selected={value === mode}
						onPress={() => value !== mode && onMode(value)}
					/>
				))}
			</View>
			{mode === 'equal' ? (
				<SplitFaces
					people={people}
					meId={flat.memberId}
					included={included}
					cents={cents}
					currency={currency}
					onToggle={onToggle}
				/>
			) : (
				<View>
					<Typography variant="meta" color="mutedForeground">
						{hint}
					</Typography>
					{people.map(({ id, name }) => {
						const self = id === flat.memberId ? 'yes' : 'no';
						return (
							<Row key={id}>
								<MemberAvatar name={name} size={FACE.reply} />
								<Typography style={{ flex: 1, minWidth: 0 }}>
									{self === 'yes' ? t('expenses-form.fields.you') : name}
								</Typography>
								{mode === 'shares' && cents(id) > 0 ? (
									<Typography color="mutedForeground">{money(cents(id))}</Typography>
								) : null}
								<TextInput
									accessibilityLabel={
										mode === 'shares'
											? t('expenses-form.split.weightAria', { self, name })
											: t('expenses-form.split.shareAria', { self, name, currency })
									}
									value={inputs[id] ?? ''}
									onChangeText={(text) => onInput(id, text)}
									placeholder={mode === 'shares' ? '0' : formatAmountInput(0, currency, locale)}
									placeholderTextColor={colors.mutedForeground}
									{...caret(colors.foreground)}
									keyboardType={
										mode === 'shares' || currencyDigits(currency) === 0
											? 'number-pad'
											: 'decimal-pad'
									}
									inputAccessoryViewButtonLabel={t('native.done')}
									returnKeyType="done"
									maxLength={mode === 'shares' ? 1 : 16}
									maxFontSizeMultiplier={1.5}
									// Android marks the text once more after the first digit, and the next one replaces it.
									selectTextOnFocus={mode === 'shares' || Platform.OS === 'ios'}
									style={[
										styles.input,
										mode === 'shares' ? styles.weight : styles.amount,
										{ color: colors.foreground, backgroundColor: colors.secondary },
									]}
								/>
								{mode === 'manual' ? (
									<Typography color="mutedForeground">
										{currencySign(currency, locale).sign}
									</Typography>
								) : null}
							</Row>
						);
					})}
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
	input: {
		minHeight: TOUCH,
		borderRadius: RADIUS.control,
		borderCurve: 'continuous',
		paddingHorizontal: 12,
		paddingVertical: 0,
		fontFamily: FONT.semibold,
		fontSize: 16,
	},
	weight: { minWidth: 52, textAlign: 'center' },
	amount: { minWidth: 108, textAlign: 'right' },
});
