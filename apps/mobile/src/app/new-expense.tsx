import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, type TextInputInstance, View } from 'react-native';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { dayKeyOf } from '@/core/utils/flat-day';
import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import { MS_PER_DAY } from '@/core/utils/time';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
import {
	AMOUNT_MAX_CENTS,
	AMOUNT_MIN_CENTS,
	amountError,
	DESCRIPTION_MAX_LENGTH,
	EXPENSE_MAX_AGE_DAYS,
} from '@/features/expenses/expense-constants';
import { resolveDefaultCategory } from '@/features/expenses/expense-default-category';
import { expenseSaveError, splitInputError } from '@/features/expenses/expense-errors';
import type { ExpensesResponse } from '@/features/expenses/expense-list-response';
import type { Expense } from '@/features/expenses/expense-types';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import { AmountInput, CategoryPicker, PayerPicker, SplitFaces } from '~/components/expense-form';
import { SheetFallback } from '~/components/expense-sheet';
import { Money } from '~/components/money';
import { MonthPicker } from '~/components/month-picker';
import { Fold } from '~/components/section-head';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, Field, Typography } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { TEXT_BLOCKED_CODE, writeError } from '~/lib/api-errors';
import { API_URL } from '~/lib/config';
import { useKeepEntries } from '~/lib/confirm';
import { dayLabel } from '~/lib/day-label';
import {
	editedSplits,
	equalSplits,
	expenseChanges,
	expenseRequest,
	expenseValues,
	splitLock,
} from '~/lib/expense-request';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { useShownExpense } from '~/lib/hidden-members';
import { locale, useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { usePeople } from '~/lib/people';
import { flatKey, flatPath, useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { GUTTER } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';
import { useIsOpen } from '~/lib/use-is-open';
import { useToday } from '~/lib/use-today';

/** Each message stands at the part of the form it is about; `form` is the server's answer. */
type Errors = { amount?: string; description?: string; split?: string; form?: string };

/** What the person has entered; the rest comes from the expense, or is a default. */
type Entered = {
	description?: string;
	amount?: string;
	category?: ExpenseCategory;
	day?: string;
	excluded?: readonly string[];
};

/** A new expense, or with an `id` the change of a stored one. */
export default function NewExpense() {
	const t = useT();
	const { id, description, category } = useLocalSearchParams<{
		id?: string;
		description?: string;
		category?: string;
	}>();
	const expenses = useExpenses();
	const members = useMembers();
	const stored = id ? expenses.data?.expenses.find((expense) => expense.id === id) : undefined;
	// Stays on the form after someone has deleted the expense, so nothing typed gets lost.
	const [shown, setShown] = useState(stored);
	if (stored && !shown) setShown(stored);
	if (id && !(shown && members.data)) {
		return (
			<Sheet title={t('expenses-form.title.edit')} close={t('native.cancel')}>
				<View style={SHEET_BODY}>
					<SheetFallback queries={[expenses, members]} gone="native.expenseGone" />
				</View>
			</Sheet>
		);
	}
	const chosen = EXPENSE_CATEGORIES.find((entry) => entry === category);
	return (
		<ExpenseForm
			stored={shown ?? null}
			prefill={{
				...(description ? { description: description.slice(0, DESCRIPTION_MAX_LENGTH) } : {}),
				...(chosen ? { category: chosen } : {}),
			}}
		/>
	);
}

function ExpenseForm({ stored, prefill }: { stored: Expense | null; prefill: Entered }) {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const client = useQueryClient();
	const show = useSnackbar();
	const shown = useShownExpense();
	const idempotent = useIdempotent();
	const isOpen = useIsOpen();
	const expenses = useExpenses().data?.expenses ?? [];
	const members = usePeople().people.filter((person) => person.active);

	// The version the form was opened on. A reload in the background does not move it, so the server
	// can tell that someone else saved meanwhile; then it follows, and what was entered stays.
	const [before, setBefore] = useState(stored);
	const [entered, setEntered] = useState(prefill);
	const start = before && expenseValues(before, flat.timeZone);
	// A stored expense keeps its currency. A new one takes the flat's as the form opens, so that a
	// repeat after a lost answer stays the same request.
	const [currency] = useState(() => normalizeCurrency(before?.currency ?? flat.currency));
	const lock = before && splitLock(before, (id) => members.some((member) => member.id === id));

	const description = entered.description ?? start?.description ?? '';
	const amount =
		(lock ? undefined : entered.amount) ??
		(start ? formatAmountInput(start.amountCents, currency, locale) : '');
	const [payerId, setPayerId] = useState(before?.paidByMemberId ?? flat.memberId);
	const startExcluded = start
		? members.map(({ id }) => id).filter((id) => !start.participantIds.includes(id))
		: [];
	const excluded = (lock ? undefined : entered.excluded) ?? startExcluded;
	const chosenCategory = entered.category ?? start?.category ?? null;
	const now = useToday();
	const today = dayKeyOf(new Date(now), flat.timeZone);
	const day = entered.day ?? start?.day ?? today;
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
	const parsed = parseAmount(amount, currency, locale);
	const amountCents = parsed ?? 0;
	useKeepEntries(
		!busy &&
			(description.trim() !== (start?.description ?? prefill.description ?? '').trim() ||
				amountCents !== (start?.amountCents ?? 0) ||
				chosenCategory !== (start?.category ?? prefill.category ?? null) ||
				day !== (start?.day ?? today) ||
				(!before && payerId !== flat.memberId) ||
				excluded.length !== startExcluded.length ||
				excluded.some((id) => !startExcluded.includes(id))),
	);

	const participantIds = participants.map((member) => member.id);
	const splits = before
		? editedSplits(before, amountCents, participantIds)
		: equalSplits(amountCents, participantIds, rotation);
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
		if (!lock && (amountCents < AMOUNT_MIN_CENTS || amountCents > AMOUNT_MAX_CENTS)) {
			found.amount = t(amountError(parsed, amount, currency, locale));
		}
		if (!description.trim()) found.description = t('expenses-form.validation.description');
		if (lock) {
			// Amount and shares are not part of this edit.
		} else if (participants.length === 0) found.split = t(splitInputError('no_members'));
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

	function reload() {
		void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
		return client.invalidateQueries({ queryKey: flatKey(flat, 'expenses') });
	}

	/** A refused text is a matter of its field; everything else the server says stands at the button. */
	function refuse(code: string, text: string) {
		if (!isOpen()) return show({ text });
		if (code !== TEXT_BLOCKED_CODE) return setErrors({ form: text });
		setErrors({ description: text });
		scroll.current?.scrollTo({ y: 0 });
		descriptionField.current?.focus();
	}

	async function update(expense: Expense) {
		const values = {
			description: description.trim(),
			category,
			amountCents: lock ? expense.amountCents : amountCents,
			day,
			participantIds: lock ? expenseValues(expense, flat.timeZone).participantIds : participantIds,
		};
		const changes = expenseChanges(expense, values, flat.timeZone);
		if (Object.keys(changes).length === 0) return router.back();
		const key = flatKey(flat, 'expenses');
		setBusy(true);
		try {
			const saved = await api<Expense>(flatPath(flat, `expenses/${expense.id}`), {
				method: 'PATCH',
				body: { ...changes, expectedUpdatedAt: expense.updatedAt },
				memberId: flat.memberId,
			});
			client.setQueryData<ExpensesResponse>(
				key,
				(data) =>
					data && {
						...data,
						expenses: data.expenses.map((item) =>
							item.id === saved.id ? { ...item, ...saved } : item,
						),
					},
			);
			void reload();
			successFeedback();
			if (isOpen()) router.back();
			show({ text: t('expenses-form.notices.updated') });
		} catch (cause) {
			const code = errorCode(cause);
			errorFeedback();
			if (code === 'expense_changed' || code === 'expense_has_settled_shares') {
				await reload();
				const latest = client
					.getQueryData<ExpensesResponse>(key)
					?.expenses.find((item) => item.id === expense.id);
				if (latest) setBefore(shown(latest));
			}
			refuse(
				code,
				code === 'expense_changed'
					? t('offline.failure.expenseChanged.detail')
					: code === 'expense_not_found'
						? t('native.expenseGone')
						: t(writeError(code, expenseSaveError(code))),
			);
			setBusy(false);
		}
	}

	async function save() {
		// A notice from the screen below would cover the button.
		show(null);
		if (!check()) return errorFeedback();
		if (before) return update(before);
		const request = expenseRequest({
			description: description.trim(),
			amountCents,
			currency,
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
			void reload();
			successFeedback();
			if (isOpen()) router.back();
			show({ text: t('expenses-form.notices.saved') });
		} catch (cause) {
			const code = errorCode(cause);
			refuse(code, t(writeError(code, expenseSaveError(code))));
			errorFeedback();
			setBusy(false);
		}
	}

	function enter(values: Entered, ...fields: (keyof Errors)[]) {
		setEntered((current) => ({ ...current, ...values }));
		clear(...fields);
	}

	const toggleParticipant = (id: string) =>
		enter(
			{
				excluded: excluded.includes(id)
					? excluded.filter((other) => other !== id)
					: [...excluded, id],
			},
			'split',
		);

	return (
		<Sheet
			title={before ? t('expenses-form.title.edit') : t('native.newExpense')}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{errors.form ?? null}</ErrorText>
					<Button
						size="large"
						label={t('expenses-form.submit.save')}
						busy={busy}
						disabled={members.length === 0}
						incomplete={(!lock && amountCents < AMOUNT_MIN_CENTS) || !description.trim()}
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
				{lock ? (
					<View style={{ gap: 8 }}>
						<Money variant="display" cents={before.amountCents} currency={currency} />
						<Typography variant="meta" color="mutedForeground">
							{t(
								lock === 'settled'
									? 'expenses-form.errors.save.hasSettledShares'
									: 'native.expenseSplitLocked',
							)}
						</Typography>
						{lock === 'elsewhere' ? (
							<Button
								variant="secondary"
								label={t('native.openWeb')}
								onPress={() =>
									openLink(
										`${API_URL}/wg/${encodeURIComponent(flat.code)}/expenses?highlight=${encodeURIComponent(before.id)}`,
									)
								}
								style={{ alignSelf: 'flex-start' }}
							/>
						) : null}
					</View>
				) : (
					<AmountInput
						ref={amountField}
						autoFocus={!before}
						value={amount}
						currency={currency}
						error={errors.amount ?? null}
						picture={expensePicture(description, category, locale)}
						share={own > 0 ? formatMoney(own, currency, { locale }) : null}
						onSubmitEditing={() => descriptionField.current?.focus()}
						onChangeText={(text) => enter({ amount: text }, 'amount')}
					/>
				)}
				<Field
					ref={descriptionField}
					error={errors.description ?? null}
					returnKeyType="done"
					label={t('expenses-form.fields.description')}
					placeholder={t('expenses-form.fields.descriptionPlaceholder')}
					value={description}
					onChangeText={(text) => enter({ description: text }, 'description')}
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
						<CategoryPicker value={category} onChange={(next) => enter({ category: next })} />
					</Fold>
					{before ? (
						<Fold field title={t('expenses-form.fields.date')} aside={dayLabel(day, t, today)}>
							<MonthPicker
								value={day}
								min={dayKeyOf(
									new Date(now - (EXPENSE_MAX_AGE_DAYS - 1) * MS_PER_DAY),
									flat.timeZone,
								)}
								max={today}
								onChange={(next) => enter({ day: next })}
							/>
						</Fold>
					) : (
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
					)}
					{lock ? null : (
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
								currency={currency}
								onToggle={toggleParticipant}
							/>
						</Fold>
					)}
					<ErrorText>{errors.split ?? null}</ErrorText>
				</View>
			</ScrollView>
		</Sheet>
	);
}
