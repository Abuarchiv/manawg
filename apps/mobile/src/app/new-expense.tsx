import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, type TextInputInstance, View } from 'react-native';
import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { formatEuroCents } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import {
	AMOUNT_MAX_CENTS,
	AMOUNT_MIN_CENTS,
	amountError,
	DESCRIPTION_MAX_LENGTH,
} from '@/features/expenses/expense-constants';
import { resolveDefaultCategory } from '@/features/expenses/expense-default-category';
import { expenseSaveError, splitInputError } from '@/features/expenses/expense-errors';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import { AmountInput, CategoryPicker, PayerPicker, SplitFaces } from '~/components/expense-form';
import { Fold } from '~/components/section-head';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, Field } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { TEXT_BLOCKED_CODE, writeError } from '~/lib/api-errors';
import { equalSplits, expenseRequest } from '~/lib/expense-request';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { flatKey, flatPath, useExpenses } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { GUTTER } from '~/lib/theme';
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

	const params = useLocalSearchParams<{ description?: string; category?: string }>();
	const [description, setDescription] = useState(
		(params.description ?? '').slice(0, DESCRIPTION_MAX_LENGTH),
	);
	const [amount, setAmount] = useState('');
	const [payerId, setPayerId] = useState(flat.memberId);
	const [excluded, setExcluded] = useState<readonly string[]>([]);
	const [chosenCategory, setChosenCategory] = useState<ExpenseCategory | null>(
		EXPENSE_CATEGORIES.find((category) => category === params.category) ?? null,
	);
	const [errors, setErrors] = useState<Errors>({});
	// Fixed while the form is open, so a reload does not move the leftover cent under the reader.
	const [rotation] = useState(expenses.length);
	const [busy, setBusy] = useState(false);
	const scroll = useRef<ScrollViewInstance>(null);
	const amountField = useRef<TextInputInstance>(null);
	const descriptionField = useRef<TextInputInstance>(null);
	const splitTop = useRef(0);

	const suggestedCategory = resolveDefaultCategory({
		description,
		expenses,
		memberId: flat.memberId,
		lastCategory: null,
		ui: locale,
	});
	const category = chosenCategory ?? suggestedCategory;
	const nameOf = (id: string) =>
		id === flat.memberId
			? t('expenses-form.fields.you')
			: (members.find((member) => member.id === id)?.name ?? '');
	const participants = members.filter((member) => !excluded.includes(member.id));
	const euros = parseEuroAmount(amount, locale);
	const amountCents = euros === null ? 0 : eurosToCents(euros);

	const participantIds = participants.map((member) => member.id);
	const splits = equalSplits(amountCents, participantIds, rotation);
	const cents = (id: string) =>
		splits.find((split) => split.debtorMemberId === id)?.amountCents ?? 0;
	const own = cents(flat.memberId);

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
			const code = errorCode(cause);
			const text = t(writeError(code, expenseSaveError(code)));
			const blocked = code === TEXT_BLOCKED_CODE;
			setErrors(blocked ? { description: text } : { form: text });
			if (blocked) {
				scroll.current?.scrollTo({ y: 0 });
				descriptionField.current?.focus();
			}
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
		<Sheet
			title={t('native.newExpense')}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{errors.form ?? null}</ErrorText>
					<Button
						size="large"
						label={t('expenses-form.submit.save')}
						busy={busy}
						disabled={members.length === 0}
						incomplete={amountCents < AMOUNT_MIN_CENTS || !description.trim()}
						onPress={() => void save()}
					/>
				</View>
			}
		>
			<ScrollView
				ref={scroll}
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={SHEET_BODY}
			>
				<AmountInput
					ref={amountField}
					value={amount}
					error={errors.amount ?? null}
					picture={expensePicture(description, category, locale)}
					share={own > 0 ? formatEuroCents(own, 'EUR', { locale }) : null}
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
				/>
				{/* These have an answer already: the row says it, a tap changes it. */}
				<View
					onLayout={({ nativeEvent }) => {
						splitTop.current = nativeEvent.layout.y;
					}}
				>
					<Fold
						field
						title={t('expenses-form.fields.category')}
						aside={t(`expenses.categories.${category}`)}
					>
						<CategoryPicker value={category} onChange={setChosenCategory} />
					</Fold>
					<Fold field title={t('expenses-form.fields.paidBy')} aside={nameOf(payerId)}>
						<PayerPicker
							people={members}
							meId={flat.memberId}
							value={payerId}
							onChange={(id) => {
								setPayerId(id);
								clear('split');
							}}
						/>
					</Fold>
					<Fold
						field
						title={t('expenses-form.split.toggleAria')}
						aside={
							excluded.length > 0
								? participantIds.map(nameOf).join(', ')
								: t('expenses-form.split.equal')
						}
					>
						<SplitFaces
							people={members}
							meId={flat.memberId}
							included={(id) => !excluded.includes(id)}
							cents={cents}
							onToggle={toggleParticipant}
						/>
					</Fold>
					<ErrorText>{errors.split ?? null}</ErrorText>
				</View>
			</ScrollView>
		</Sheet>
	);
}
