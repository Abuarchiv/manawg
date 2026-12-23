import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
	ScrollView,
	type ScrollViewInstance,
	StyleSheet,
	type TextInputInstance,
	View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import {
	AMOUNT_MAX_CENTS,
	AMOUNT_MIN_CENTS,
	amountError,
	DESCRIPTION_MAX_LENGTH,
} from '@/features/expenses/expense-constants';
import { resolveDefaultCategory } from '@/features/expenses/expense-default-category';
import { expenseSaveError, splitInputError } from '@/features/expenses/expense-errors';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import {
	AmountInput,
	CategoryPicker,
	Labelled,
	ParticipantRow,
	PayerPicker,
} from '~/components/expense-form';
import { Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, Card, ErrorText, Field } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { equalSplits, expenseRequest } from '~/lib/expense-request';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { guessCategory } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { flatKey, flatPath, useExpenses } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { GUTTER, useColors } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';

/** Each message stands at the part of the form it is about; `form` is the server's answer. */
type Errors = { amount?: string; description?: string; split?: string; form?: string };

export default function NewExpense() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const expenses = useExpenses().data?.expenses ?? [];
	const members = usePeople().people.filter((person) => person.active);
	const colors = useColors();

	const suggested = useLocalSearchParams<{ description?: string }>().description ?? '';
	const [description, setDescription] = useState(suggested.slice(0, DESCRIPTION_MAX_LENGTH));
	const [amount, setAmount] = useState('');
	const [payerId, setPayerId] = useState(flat.memberId);
	const [excluded, setExcluded] = useState<readonly string[]>([]);
	const [chosenCategory, setChosenCategory] = useState<ExpenseCategory | null>(null);
	const [errors, setErrors] = useState<Errors>({});
	// Fixed while the form is open, so a reload does not move the leftover cent under the reader.
	const [rotation] = useState(expenses.length);
	const [busy, setBusy] = useState(false);
	const scroll = useRef<ScrollViewInstance>(null);
	const amountField = useRef<TextInputInstance>(null);
	const descriptionField = useRef<TextInputInstance>(null);
	const splitTop = useRef(0);

	const known = resolveDefaultCategory({
		description,
		expenses,
		memberId: flat.memberId,
		lastCategory: null,
	});
	const suggestedCategory = known === 'other' ? guessCategory(description) : known;
	const participants = members.filter((member) => !excluded.includes(member.id));
	const euros = parseEuroAmount(amount, locale);
	const amountCents = euros === null ? 0 : eurosToCents(euros);

	const participantIds = participants.map((member) => member.id);
	const splits = equalSplits(amountCents, participantIds, rotation);

	const clear = (...fields: (keyof Errors)[]) =>
		setErrors((current) => {
			const next = { ...current };
			for (const field of [...fields, 'form' as const]) delete next[field];
			return next;
		});

	/** What is missing, and the first place to fix it brought into view. */
	function check(): boolean {
		const found: Errors = {};
		if (amountCents < AMOUNT_MIN_CENTS || amountCents > AMOUNT_MAX_CENTS) {
			found.amount = t(amountError(euros, amount));
		}
		if (!description.trim()) found.description = t('expenses-form.validation.description');
		if (participants.length === 0) found.split = t(splitInputError('no_members'));
		else if (!found.amount && !checkPaidByGuard(payerId, flat.memberId, splits).ok) {
			found.split = t('native.expenseIncludeYourself');
		}
		setErrors(found);
		if (found.amount || found.description) {
			scroll.current?.scrollTo({ y: 0 });
			(found.amount ? amountField : descriptionField).current?.focus();
		} else if (found.split) scroll.current?.scrollTo({ y: splitTop.current - GUTTER });
		return Object.keys(found).length === 0;
	}

	async function save() {
		// A notice from the screen below would cover the button.
		show(null);
		if (!check()) return errorFeedback();
		const request = expenseRequest({
			description: description.trim(),
			amountCents,
			chosenCategory,
			suggestedCategory,
			paidByMemberId: payerId,
			participantIds,
			rotation,
		});
		setBusy(true);
		try {
			await idempotent('create', request, (idempotencyKey, body) =>
				api(flatPath(flat, 'expenses'), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			void client.invalidateQueries({ queryKey: flatKey(flat, 'expenses') });
			void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
			successFeedback();
			router.back();
			show({ text: t('expenses-form.notices.saved') });
		} catch (cause) {
			setErrors({ form: t(expenseSaveError(errorCode(cause))) });
			errorFeedback();
			setBusy(false);
		}
	}

	function toggleParticipant(id: string) {
		if (excluded.includes(id)) setExcluded(excluded.filter((other) => other !== id));
		else setExcluded([...excluded, id]);
		clear('split');
	}

	return (
		<Sheet title={t('native.newExpense')} close={t('expenses-form.actions.cancel')}>
			<ScrollView
				ref={scroll}
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ padding: GUTTER, paddingBottom: 28, gap: 24 }}
			>
				<AmountInput
					ref={amountField}
					value={amount}
					error={errors.amount ?? null}
					onSubmitEditing={() => descriptionField.current?.focus()}
					onChangeText={(text) => {
						setAmount(text);
						clear('amount');
					}}
				/>
				<Field
					ref={descriptionField}
					error={errors.description ?? null}
					returnKeyType="done"
					label={t('expenses-form.fields.description')}
					placeholder={t('expenses-form.fields.descriptionPlaceholder')}
					value={description}
					onChangeText={(text) => {
						setDescription(text);
						clear('description');
					}}
					maxLength={DESCRIPTION_MAX_LENGTH}
					style={{ backgroundColor: colors.card }}
				/>
				<Labelled label={t('expenses-form.fields.paidBy')}>
					<PayerPicker
						people={members}
						value={payerId}
						onChange={(id) => {
							setPayerId(id);
							clear('split');
						}}
					/>
				</Labelled>
				<View
					onLayout={({ nativeEvent }) => {
						splitTop.current = nativeEvent.layout.y;
					}}
				>
					<Labelled label={t('native.sharedWith')}>
						<Card>
							{members.map((member, index) => (
								<ParticipantRow
									key={member.id}
									person={member}
									first={index === 0}
									included={!excluded.includes(member.id)}
									cents={
										splits.find((split) => split.debtorMemberId === member.id)?.amountCents ?? 0
									}
									onToggle={() => toggleParticipant(member.id)}
								/>
							))}
						</Card>
						<ErrorText>{errors.split ?? null}</ErrorText>
					</Labelled>
				</View>
				<CategoryPicker value={chosenCategory ?? suggestedCategory} onChange={setChosenCategory} />
			</ScrollView>
			<SafeAreaView
				edges={['bottom']}
				style={{
					paddingHorizontal: GUTTER,
					paddingVertical: 12,
					gap: 12,
					borderTopWidth: StyleSheet.hairlineWidth,
					borderTopColor: colors.border,
				}}
			>
				<ErrorText>{errors.form ?? null}</ErrorText>
				<Button
					label={t('expenses-form.submit.save')}
					busy={busy}
					disabled={members.length === 0}
					onPress={() => void save()}
				/>
			</SafeAreaView>
		</Sheet>
	);
}
