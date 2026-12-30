import type { Ref } from 'react';
import { StyleSheet, TextInput, type TextInputInstance, View } from 'react-native';
import { formatAmountInput } from '@/core/utils/amount';
import { currencySign, formatMoney } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import { CATEGORY_THINGS } from '@/features/expenses/components/ledger/expense-picture';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import type { Thing as ThingName } from '@/shared/things';
import { FaceGrid, useFaceTile } from '~/components/face-grid';
import { Glyph } from '~/components/glyph';
import { Thing } from '~/components/thing';
import { ErrorText, MemberAvatar, nameLines, Tappable, Typography } from '~/components/ui';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import type { Person } from '~/lib/people';
import { caret, FACE, FONT, useColors } from '~/lib/theme';

/** The largest amount with group separators and three decimals. */
const AMOUNT_MAX_LENGTH = 16;
/** The currency sign next to the digits, as in the amount field of the web app. */
const SIGN_SCALE = 0.66;
/** Ascent and descent of Mona Sans: at this height the field and the text that sizes it share a baseline. */
const MONA_HEIGHT = 1.41;
/** Room for the cursor beside the digits; they still start at the edge of the page. */
const FIELD_ROOM = 4;

/**
 * The amount as the largest thing of the sheet, with a picture of what it was for beside it and
 * the own share below. The field is as wide as its text, so amount and currency sign stay one figure.
 */
export function AmountInput({
	value,
	currency,
	onChangeText,
	onSubmitEditing,
	error,
	picture,
	share,
	autoFocus = true,
	ref,
}: {
	value: string;
	currency: string;
	onChangeText: (text: string) => void;
	onSubmitEditing: () => void;
	error?: string | null;
	/** What the money went on; nothing for the fallback. */
	picture: ThingName;
	/** The own share, once the amount is a number. */
	share: string | null;
	/** Off for an expense that has an amount already. */
	autoFocus?: boolean;
	ref?: Ref<TextInputInstance>;
}) {
	const t = useT();
	const colors = useColors();
	const placeholder = formatAmountInput(0, currency, locale);
	const size = value.length > 11 ? 28 : value.length > 8 ? 36 : 44;
	// Intl decides the sign and its side, as in the web app.
	const { sign: signText, first: signFirst } = currencySign(currency, locale);
	// No line height: iOS would lift the field off the baseline of the sign beside it.
	const figure = { fontSize: size, lineHeight: undefined, letterSpacing: -size * 0.045 };
	const box = Math.max(64, 104 - Math.max(0, value.length - 4) * 12);
	const sign = (
		<Typography
			allowFontScaling={false}
			style={{ fontFamily: FONT.semibold, fontSize: size * SIGN_SCALE, lineHeight: size }}
			color={value ? 'foreground' : 'input'}
		>
			{signText}
		</Typography>
	);
	return (
		<View style={{ gap: 4 }}>
			<View style={{ minHeight: 88, justifyContent: 'center' }}>
				{picture === 'coins' ? null : (
					<View
						pointerEvents="none"
						accessibilityElementsHidden
						importantForAccessibility="no-hide-descendants"
						style={{ position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center' }}
					>
						<Thing thing={picture} box={box} shadow />
					</View>
				)}
				<View style={[styles.amountLine, !signFirst && { marginLeft: -FIELD_ROOM }]}>
					{signFirst ? sign : null}
					<View>
						<Typography
							accessibilityElementsHidden
							importantForAccessibility="no"
							allowFontScaling={false}
							numberOfLines={1}
							style={[
								styles.amount,
								figure,
								{
									opacity: value ? 0 : 1,
									paddingHorizontal: FIELD_ROOM,
									lineHeight: size * MONA_HEIGHT,
								},
							]}
							color="input"
						>
							{value || placeholder}
						</Typography>
						<TextInput
							ref={ref}
							accessibilityLabel={t('expenses-form.fields.amount')}
							accessibilityHint={error ?? undefined}
							{...caret(colors.foreground)}
							allowFontScaling={false}
							value={value}
							onChangeText={onChangeText}
							onSubmitEditing={onSubmitEditing}
							submitBehavior="submit"
							returnKeyType="next"
							keyboardType={currencyDigits(currency) === 0 ? 'number-pad' : 'decimal-pad'}
							// The button above the number pad, which iOS leaves in English.
							inputAccessoryViewButtonLabel={t('home.stories.next')}
							maxLength={AMOUNT_MAX_LENGTH}
							autoFocus={autoFocus}
							style={[
								StyleSheet.absoluteFill,
								styles.amount,
								figure,
								styles.amountField,
								{ color: colors.foreground },
							]}
						/>
					</View>
					{signFirst ? null : sign}
				</View>
			</View>
			{error ? (
				<ErrorText>{error}</ErrorText>
			) : share ? (
				<Typography variant="meta" style={{ minHeight: 18 }}>
					{`${t('expenses-form.fields.yourShare')} `}
					<Typography variant="meta" style={{ fontFamily: FONT.semibold }}>
						{share}
					</Typography>
				</Typography>
			) : (
				<View style={{ minHeight: 18 }} />
			)}
		</View>
	);
}

/** The categories as photos, all in sight; the chosen one has a dark ring. */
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
		<View
			accessibilityRole="radiogroup"
			accessibilityLabel={t('expenses-form.fields.category')}
			style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, paddingBottom: 12 }}
		>
			{EXPENSE_CATEGORIES.map((category) => {
				const selected = category === value;
				return (
					<Tappable
						key={category}
						accessibilityRole="radio"
						accessibilityState={{ checked: selected }}
						accessibilityLabel={t(`expenses.categories.${category}`)}
						onPress={() => {
							tapFeedback();
							onChange(category);
						}}
						style={{ width: '33.333%', alignItems: 'center', gap: 6 }}
					>
						<View
							style={[
								styles.categoryPhoto,
								{
									backgroundColor: colors.secondary,
									borderColor: selected ? colors.foreground : 'transparent',
								},
							]}
						>
							<Thing thing={CATEGORY_THINGS[category]} box={50} />
						</View>
						<Typography
							variant="meta"
							style={{ textAlign: 'center', fontFamily: selected ? FONT.semibold : FONT.regular }}
						>
							{t(`expenses.categories.${category}`)}
						</Typography>
					</Tappable>
				);
			})}
		</View>
	);
}

/** One person as a face of 56 with the name below and, once in, what they pay. */
function FaceTile({
	person,
	name,
	caption,
	dimmed = false,
	selected = false,
	badge = false,
	role,
	label,
	onPress,
}: {
	person: Person;
	name: string;
	caption?: string | null;
	dimmed?: boolean;
	selected?: boolean;
	badge?: boolean;
	role: 'radio' | 'checkbox';
	label: string;
	onPress: () => void;
}) {
	const colors = useColors();
	const width = useFaceTile();
	return (
		<Tappable
			accessibilityRole={role}
			accessibilityState={{ checked: selected || badge }}
			accessibilityLabel={label}
			onPress={() => {
				tapFeedback();
				onPress();
			}}
			style={[styles.tile, width ? { width } : null]}
		>
			<View
				style={[
					styles.ring,
					{ borderColor: selected ? colors.foreground : 'transparent' },
					dimmed && { opacity: 0.45, transform: [{ scale: 0.85 }] },
				]}
			>
				<MemberAvatar name={person.name} size={FACE.strip} />
				{badge ? (
					<View
						style={[
							styles.badge,
							{ backgroundColor: colors.brand, boxShadow: `0 0 0 2px ${colors.background}` },
						]}
					>
						<Glyph name="check" size={10} color={colors.onBrand} strokeWidth={4} />
					</View>
				) : null}
			</View>
			<Typography
				variant="meta"
				numberOfLines={nameLines()}
				style={{
					fontFamily: selected ? FONT.semibold : FONT.regular,
					maxWidth: '100%',
					textAlign: 'center',
				}}
			>
				{name}
			</Typography>
			{caption ? (
				<Typography
					variant="meta"
					numberOfLines={1}
					adjustsFontSizeToFit
					minimumFontScale={0.7}
					style={{ fontFamily: FONT.semibold, width: '100%', textAlign: 'center' }}
				>
					{caption}
				</Typography>
			) : null}
		</Tappable>
	);
}

/** Who pays: one face, with a ring. */
export function PayerPicker({
	people,
	meId,
	value,
	onChange,
}: {
	people: Person[];
	meId: string;
	value: string;
	onChange: (id: string) => void;
}) {
	const t = useT();
	return (
		<FaceGrid
			count={people.length}
			accessibilityRole="radiogroup"
			accessibilityLabel={t('expenses-form.fields.paidBy')}
		>
			{people.map((person) => (
				<FaceTile
					key={person.id}
					person={person}
					name={person.id === meId ? t('expenses-form.fields.you') : person.name}
					label={person.name}
					role="radio"
					selected={person.id === value}
					onPress={() => onChange(person.id)}
				/>
			))}
		</FaceGrid>
	);
}

/** Who shares the expense: a tap takes a face out or back in, and each shows its part. */
export function SplitFaces({
	people,
	meId,
	included,
	cents,
	currency,
	onToggle,
}: {
	people: Person[];
	meId: string;
	included: (id: string) => boolean;
	cents: (id: string) => number;
	currency: string;
	onToggle: (id: string) => void;
}) {
	const t = useT();
	return (
		<FaceGrid
			count={people.length}
			accessibilityRole="list"
			accessibilityLabel={t('expenses-form.split.participantsAria')}
		>
			{people.map((person) => {
				const taking = included(person.id);
				const name = person.id === meId ? t('expenses-form.fields.you') : person.name;
				const share =
					taking && cents(person.id) > 0
						? formatMoney(cents(person.id), currency, { locale })
						: null;
				return (
					<FaceTile
						key={person.id}
						person={person}
						name={name}
						caption={share}
						label={share ? `${name}, ${share}` : name}
						role="checkbox"
						badge={taking}
						dimmed={!taking}
						onPress={() => onToggle(person.id)}
					/>
				);
			})}
		</FaceGrid>
	);
}

const styles = StyleSheet.create({
	amountLine: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
	amount: { fontFamily: FONT.semibold },
	amountField: { padding: 0, paddingHorizontal: FIELD_ROOM },
	categoryPhoto: {
		width: FACE.portrait,
		height: FACE.portrait,
		borderRadius: FACE.portrait / 2,
		borderWidth: 2.5,
		alignItems: 'center',
		justifyContent: 'center',
	},
	tile: { width: 72, alignItems: 'center', gap: 2 },
	ring: { padding: 3, borderWidth: 2.5, borderRadius: 34, marginBottom: 4 },
	badge: {
		position: 'absolute',
		right: -2,
		bottom: -2,
		width: FACE.picture,
		height: FACE.picture,
		borderRadius: FACE.picture / 2,
		alignItems: 'center',
		justifyContent: 'center',
	},
});
