import type { ReactNode, Ref } from 'react';
import { StyleSheet, TextInput, type TextInputInstance, View } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import { CheckCircle } from '~/components/check-circle';
import { Glyph } from '~/components/glyph';
import {
	Avatar,
	DISC,
	DISC_INSET,
	ErrorText,
	Row,
	RowPressable,
	Tappable,
	Typography,
} from '~/components/ui';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { categoryGlyph } from '~/lib/item-glyph';
import type { Person } from '~/lib/people';
import { FONT, TOUCH, useColors } from '~/lib/theme';

const AMOUNT_MAX_LENGTH = 12;
/** The currency sign next to the digits, in the proportion of `Money`. */
const SIGN_SCALE = 0.62;

/** The field is as wide as its text, so amount and currency sign stay centred as one figure. */
export function AmountInput({
	value,
	onChangeText,
	onSubmitEditing,
	error,
	ref,
}: {
	value: string;
	onChangeText: (text: string) => void;
	onSubmitEditing: () => void;
	error?: string | null;
	ref?: Ref<TextInputInstance>;
}) {
	const t = useT();
	const colors = useColors();
	const placeholder = t('expenses-form.fields.amountPlaceholder');
	const size = value.length > 8 ? 42 : value.length > 6 ? 50 : 60;
	const figure = { fontSize: size, lineHeight: size + 10 };
	const sign = (
		<Typography
			allowFontScaling={false}
			style={{ fontFamily: FONT.semibold, fontSize: size * SIGN_SCALE, lineHeight: size }}
			color={value ? 'mutedForeground' : 'faint'}
		>
			€
		</Typography>
	);
	return (
		<View style={{ gap: 4 }}>
			<View style={styles.amountLine}>
				{locale === 'en' ? sign : null}
				<View>
					<Typography
						accessibilityElementsHidden
						importantForAccessibility="no"
						allowFontScaling={false}
						numberOfLines={1}
						style={[styles.amount, figure, { opacity: 0, paddingHorizontal: 4 }]}
					>
						{value || placeholder}
					</Typography>
					<TextInput
						ref={ref}
						accessibilityLabel={t('expenses-form.fields.amount')}
						accessibilityHint={error ?? undefined}
						placeholder={placeholder}
						placeholderTextColor={colors.faint}
						selectionColor={colors.foreground}
						allowFontScaling={false}
						value={value}
						onChangeText={onChangeText}
						onSubmitEditing={onSubmitEditing}
						submitBehavior="submit"
						returnKeyType="next"
						keyboardType="decimal-pad"
						maxLength={AMOUNT_MAX_LENGTH}
						autoFocus
						style={[
							StyleSheet.absoluteFill,
							styles.amount,
							figure,
							styles.amountField,
							{ color: colors.foreground },
						]}
					/>
				</View>
				{locale === 'en' ? null : sign}
			</View>
			{error ? (
				<View style={{ alignItems: 'center' }}>
					<ErrorText>{error}</ErrorText>
				</View>
			) : null}
		</View>
	);
}

export function Labelled({ label, children }: { label: string; children: ReactNode }) {
	return (
		<View style={{ gap: 8 }}>
			<Typography variant="meta" style={{ fontFamily: FONT.semibold }}>
				{label}
			</Typography>
			{children}
		</View>
	);
}

export function CategoryPicker({
	value,
	onChange,
}: {
	value: ExpenseCategory;
	onChange: (category: ExpenseCategory) => void;
}) {
	const t = useT();
	const colors = useColors();
	return (
		<Labelled label={t('expenses-form.fields.category')}>
			<View
				accessibilityRole="radiogroup"
				accessibilityLabel={t('expenses-form.fields.category')}
				style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
			>
				{EXPENSE_CATEGORIES.map((category) => {
					const selected = category === value;
					const color = selected ? 'background' : 'foreground';
					return (
						<Tappable
							key={category}
							accessibilityRole="radio"
							accessibilityState={{ checked: selected }}
							onPress={() => {
								tapFeedback();
								onChange(category);
							}}
							style={[
								styles.category,
								{ backgroundColor: selected ? colors.foreground : colors.card },
							]}
						>
							<Glyph name={categoryGlyph(category)} size={18} color={colors[color]} />
							<Typography variant="meta" color={color} style={{ fontFamily: FONT.semibold }}>
								{t(`expenses.categories.${category}`)}
							</Typography>
						</Tappable>
					);
				})}
			</View>
		</Labelled>
	);
}

export function PayerPicker({
	people,
	value,
	onChange,
}: {
	people: Person[];
	value: string;
	onChange: (id: string) => void;
}) {
	const t = useT();
	const colors = useColors();
	return (
		<View
			accessibilityRole="radiogroup"
			accessibilityLabel={t('expenses-form.fields.paidBy')}
			style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, marginLeft: -8 }}
		>
			{people.map((person) => {
				const selected = person.id === value;
				return (
					<Tappable
						key={person.id}
						accessibilityRole="radio"
						accessibilityState={{ checked: selected }}
						accessibilityLabel={person.name}
						onPress={() => {
							tapFeedback();
							onChange(person.id);
						}}
						style={styles.payer}
					>
						<View
							style={[
								styles.payerRing,
								{ borderColor: selected ? colors.foreground : 'transparent' },
							]}
						>
							<Avatar name={person.name} color={person.color} size={48} />
						</View>
						<Typography
							variant="meta"
							numberOfLines={1}
							color={selected ? 'foreground' : 'mutedForeground'}
							style={{ fontFamily: selected ? FONT.bold : FONT.regular }}
						>
							{person.name}
						</Typography>
					</Tappable>
				);
			})}
		</View>
	);
}

export function ParticipantRow({
	person,
	first,
	included,
	cents,
	onToggle,
}: {
	person: Person;
	first: boolean;
	included: boolean;
	cents: number;
	onToggle: () => void;
}) {
	const share = included && cents > 0 ? formatEuroCents(cents, 'EUR', { locale }) : null;
	return (
		<RowPressable
			accessibilityRole="checkbox"
			accessibilityState={{ checked: included }}
			accessibilityLabel={share ? `${person.name}, ${share}` : person.name}
			onPress={() => {
				tapFeedback();
				onToggle();
			}}
		>
			<Row first={first} inset={DISC_INSET} style={{ minHeight: 60 }}>
				<Avatar name={person.name} color={person.color} size={DISC} />
				<Typography
					variant="strong"
					color={included ? 'foreground' : 'mutedForeground'}
					numberOfLines={1}
					style={{ flex: 1 }}
				>
					{person.name}
				</Typography>
				{share ? <Typography variant="amount">{share}</Typography> : null}
				<CheckCircle checked={included} color={person.color} />
			</Row>
		</RowPressable>
	);
}

const styles = StyleSheet.create({
	amountLine: {
		flexDirection: 'row',
		justifyContent: 'center',
		alignItems: 'baseline',
		gap: 4,
		paddingTop: 12,
	},
	amount: {
		fontFamily: FONT.heavy,
		letterSpacing: -2,
		fontVariant: ['tabular-nums'],
	},
	amountField: { padding: 0, paddingHorizontal: 4, textAlign: 'center' },
	category: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		minHeight: TOUCH,
		paddingHorizontal: 16,
		borderRadius: TOUCH / 2,
	},
	payer: { width: 72, alignItems: 'center', gap: 6 },
	payerRing: { padding: 3, borderWidth: 2.5, borderRadius: 32 },
});
