import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, type TextInputInstance, View } from 'react-native';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { dayKeyOf, toDayKey } from '@/core/utils/flat-day';
import { inputDateToIso } from '@/core/utils/local-date';
import { formatMoney } from '@/core/utils/money';
import { MS_PER_DAY } from '@/core/utils/time';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import {
	DESCRIPTION_MAX_LENGTH,
	isValidAmount,
	RECURRING_INTERVAL_OPTIONS,
} from '@/features/expenses/expense-constants';
import { resolveDefaultCategory } from '@/features/expenses/expense-default-category';
import {
	buildSplitsFromForm,
	defaultShareWeights,
	splitCandidates,
} from '@/features/expenses/expense-split-input';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import { recurringSaveError } from '@/features/expenses/recurring-errors';
import {
	buildRecurringSplits,
	initialEqualParticipants,
	initialManualMap,
	type RecurringFormValues,
	recurringAmountError,
	recurringDueCheck,
	recurringSplitError,
	type SplitMode,
} from '@/features/expenses/recurring-form-model';
import { Chip } from '~/components/chore-form';
import { AmountInput, CategoryPicker, PayerPicker } from '~/components/expense-form';
import { SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { MonthPicker } from '~/components/month-picker';
import { RecurringSplitFields } from '~/components/recurring-split';
import { Fold } from '~/components/section-head';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, Field, Spoken } from '~/components/ui';
import { TEXT_BLOCKED_CODE, writeError } from '~/lib/api-errors';
import { useKeepEntries } from '~/lib/confirm';
import { dayLabel } from '~/lib/day-label';
import { errorFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useMembers, useRecurring } from '~/lib/queries';
import { keepShares, recurringChanges } from '~/lib/recurring';
import { useRecurringSuggestion } from '~/lib/recurring-hints';
import { useFlat } from '~/lib/session';
import { GUTTER } from '~/lib/theme';
import { useIsOpen } from '~/lib/use-is-open';
import { useRecurringActions } from '~/lib/use-recurring-actions';
import { useToday } from '~/lib/use-today';

/** A start this far back is booked in one go; the server takes no older one. */
const MAX_PAST_DAYS = 365;

/** Each message stands at the part of the form it is about; `form` is the server's answer. */
type Errors = {
	amount?: string;
	description?: string;
	due?: string;
	split?: string;
	form?: string;
};

/** What the person has entered; the rest comes from the fixed cost, or is a default. */
type Entered = {
	description?: string;
	amount?: string;
	category?: ExpenseCategory;
	payerId?: string;
	months?: number;
	/** Calendar day of the flat, as `YYYY-MM-DD`. */
	day?: string;
	mode?: SplitMode;
	/** Who shares equally; null is everybody. */
	participantIds?: string[] | null;
	/** Weight or amount of each person. */
	inputs?: Record<string, string>;
};

/**
 * A new fixed cost, or with an `id` the change of a stored one. `suggested` starts it with the
 * expense that comes back every month.
 */
export default function NewRecurring() {
	const t = useT();
	const { id, description, suggested } = useLocalSearchParams<{
		id?: string;
		description?: string;
		suggested?: string;
	}>();
	const recurring = useRecurring();
	const members = useMembers();
	const stored = id ? recurring.data?.recurringExpenses.find((item) => item.id === id) : undefined;
	// Stays on the form after someone has deleted it, so nothing typed gets lost.
	const [shown, setShown] = useState(stored);
	if (stored && stored !== shown) setShown(stored);
	// As it was when the form opened: saving it takes the suggestion away.
	const { found, dismiss } = useRecurringSuggestion();
	const [suggestion] = useState(suggested ? found : null);
	if (!members.data || (id && !shown)) {
		return (
			<Sheet
				title={t(
					id ? 'expenses-recurring.modal.editTitle' : 'expenses-recurring.modal.createTitle',
				)}
				close={t('native.cancel')}
			>
				<View style={SHEET_BODY}>
					<SheetFallback
						queries={id ? [recurring, members] : [members]}
						lead={{ key: 'expenses-recurring.page.loadError.lead' }}
						gone="expenses.notices.templateGone"
					/>
				</View>
			</Sheet>
		);
	}
	return (
		<RecurringForm
			stored={shown ?? null}
			suggestion={suggestion?.values ?? null}
			// Under another name it would be suggested again, and booked twice.
			onCreated={() => suggestion && dismiss(suggestion.key)}
			name={description?.slice(0, DESCRIPTION_MAX_LENGTH) ?? ''}
		/>
	);
}

function RecurringForm({
	stored,
	suggestion,
	onCreated,
	name,
}: {
	stored: RecurringExpense | null;
	suggestion: RecurringFormValues | null;
	onCreated: () => void;
	name: string;
}) {
	const t = useT();
	const flat = useFlat();
	const close = useCloseSheet();
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const { people, find } = usePeople();
	const { create, save, busy } = useRecurringActions();
	const active = people.filter((person) => person.active);

	// The version the form was opened on. A reload in the background does not move it, so the server
	// can tell that someone else saved meanwhile; then it follows, and what was entered stays.
	const [before, setBefore] = useState(stored);
	const [behind, setBehind] = useState(false);
	if (behind && stored !== before) {
		setBefore(stored);
		setBehind(false);
	}
	const [entered, setEntered] = useState<Entered>({});
	const [errors, setErrors] = useState<Errors>({});
	const scroll = useRef<ScrollViewInstance>(null);
	const amountField = useRef<TextInputInstance>(null);
	const descriptionField = useRef<TextInputInstance>(null);
	const rowsTop = useRef(0);

	// What the fields start with; everything about editing reads `before`.
	const start = before ?? suggestion ?? undefined;
	const [currency] = useState(start?.currency ?? flat.currency);
	const today = dayKeyOf(new Date(useToday()), flat.timeZone);
	const startDay = start ? toDayKey(start.nextDueAt, flat.timeZone) : today;
	const description = entered.description ?? start?.description ?? name;
	const amount =
		entered.amount ?? (start ? formatAmountInput(start.amountCents, currency, locale) : '');
	const category =
		entered.category ??
		start?.category ??
		// Without a hint in the words a fixed cost is most likely about the flat itself.
		resolveDefaultCategory({
			description,
			expenses: [],
			memberId: flat.memberId,
			lastCategory: 'housing',
			ui: locale,
		});
	const payerId = entered.payerId ?? start?.paidByMemberId ?? flat.memberId;
	const months = entered.months ?? start?.intervalMonths ?? 1;
	const day = entered.day ?? startDay;

	const startSplit = initialEqualParticipants(start, active);
	const custom = startSplit === 'manual' || startSplit === 'shares';
	const mode = entered.mode ?? (custom ? startSplit : 'equal');
	const participantIds =
		entered.participantIds === undefined ? (custom ? null : startSplit) : entered.participantIds;
	const inputs = entered.inputs ?? initialManualMap(start, locale);
	const parsed = parseAmount(amount, currency, locale);
	const amountCents = isValidAmount(parsed) ? parsed : null;
	const candidates = splitCandidates(people, mode, inputs);
	// An equal split that did not change keeps its leftover cent with the same person.
	const equal =
		mode === 'equal' && amountCents !== null
			? buildSplitsFromForm({
					splitMode: mode,
					members: people,
					manualSplits: inputs,
					amountCents,
					currency,
					locale,
					rotationOffset: 0,
					participantIds,
					previousSplits: start?.splits,
				})
			: null;
	const built = equal?.ok
		? equal.splits
		: buildRecurringSplits({
				amountCents,
				splitMode: mode,
				activeMembers: active,
				splitCandidates: candidates,
				manualSplits: inputs,
				participantIds,
				currency,
				locale,
			});
	// Weights that did not change keep it as well.
	const next = before && typeof built !== 'string' ? keepShares(before, amountCents, built) : built;
	const splits = typeof next === 'string' ? [] : next;
	const own = splits.find((split) => split.debtorMemberId === flat.memberId)?.amountCents ?? 0;
	const nextDueAt =
		before && day === startDay ? before.nextDueAt : inputDateToIso(day, flat.timeZone);
	const { missedBookings } =
		before && day === startDay
			? { missedBookings: 0 }
			: recurringDueCheck(day, undefined, today, months, flat.timeZone);

	const values: RecurringFormValues | null =
		amountCents === null || nextDueAt === null || typeof next === 'string'
			? null
			: {
					description: description.trim(),
					category,
					amountCents,
					currency,
					paidByMemberId: payerId,
					intervalMonths: months,
					nextDueAt,
					splits: next,
				};
	const changes = before && values ? recurringChanges(before, values) : null;
	// Shares of someone who moved out are gone from the form at once; that alone is no entry.
	useKeepEntries(
		busy !== 'save' &&
			Object.keys(entered).length > 0 &&
			(!changes || Object.keys(changes).length > 0),
	);

	function enter(next: Entered, ...fields: (keyof Errors)[]) {
		setEntered((current) => ({ ...current, ...next }));
		setErrors((current) => {
			const left = { ...current };
			for (const field of [...fields, 'form' as const]) delete left[field];
			return left;
		});
	}

	/** Weights start at one each, amounts with what everybody carries right now. */
	function changeMode(next: SplitMode) {
		enter(
			{
				mode: next,
				...(next === 'shares' ? { inputs: defaultShareWeights(active, participantIds) } : {}),
				...(next === 'manual'
					? {
							inputs: Object.fromEntries(
								splits.map((split) => [
									split.debtorMemberId,
									formatAmountInput(split.amountCents, currency, locale),
								]),
							),
						}
					: {}),
			},
			'split',
		);
	}

	function toggle(id: string) {
		const chosen = participantIds ?? active.map((person) => person.id);
		const next = chosen.includes(id) ? chosen.filter((other) => other !== id) : [...chosen, id];
		enter({ participantIds: next.length === active.length ? null : next }, 'split');
	}

	/** Shows what is wrong and brings the first place to fix it into view. */
	function fail(found: Errors) {
		errorFeedback();
		setErrors(found);
		if (found.amount || found.description) {
			scroll.current?.scrollTo({ y: 0 });
			(found.amount ? amountField : descriptionField).current?.focus();
		} else if (found.due) scroll.current?.scrollTo({ y: rowsTop.current - GUTTER });
		// The message stands below the people and has to be there before it can be scrolled to.
		else if (found.split) requestAnimationFrame(() => scroll.current?.scrollToEnd());
	}

	function problems(): Errors {
		const found: Errors = {};
		if (amountCents === null)
			found.amount = t(recurringAmountError(parsed, amount, currency, locale));
		if (!description.trim()) found.description = t('expenses-recurring.form.error.description');
		if (nextDueAt === null) found.due = t('expenses-recurring.form.error.dueMissing');
		if (built === 'no_members') found.split = t('expenses-recurring.form.error.noMembers');
		else if (typeof built === 'string' && built !== 'amount_invalid')
			found.split = t(recurringSplitError(built));
		else if (
			values &&
			(!changes || changes.splits || changes.paidByMemberId) &&
			!checkPaidByGuard(payerId, flat.memberId, values.splits).ok
		)
			found.split = t('native.expenseIncludeYourself');
		return found;
	}

	async function submit() {
		// A notice from the screen below would cover the button.
		show(null);
		const found = problems();
		if (!values || Object.keys(found).length > 0) return fail(found);
		if (changes && Object.keys(changes).length === 0) return close();
		const code = before && changes ? await save(before, changes) : await create(values);
		if (code === null) {
			if (!before) onCreated();
			close();
			return show({
				text: t(
					before ? 'expenses-recurring.notice.updated' : 'expenses-recurring.notice.created',
					{
						name: values.description,
					},
				),
			});
		}
		if (code === 'recurring_expense_changed') setBehind(true);
		const text = t(
			code === 'recurring_expense_not_found'
				? { key: 'expenses.notices.templateGone' }
				: writeError(code, recurringSaveError(code, before ? 'updated' : 'created')),
		);
		if (!isOpen()) return show({ text });
		if (code === TEXT_BLOCKED_CODE) return fail({ description: text });
		setErrors({ form: text });
	}

	const nameOf = (id: string) =>
		id === flat.memberId
			? t('expenses-recurring.form.you')
			: (find(id)?.name ?? t('expenses-recurring.row.unknownPayer'));
	const everyText = (count: number) => t('expenses-recurring.form.every', { months: count });
	const intervals: number[] = RECURRING_INTERVAL_OPTIONS.map((option) => option.value);
	const taking = mode === 'equal' ? (participantIds ?? active).length : 0;
	return (
		<Sheet
			title={t(
				before ? 'expenses-recurring.modal.editTitle' : 'expenses-recurring.modal.createTitle',
			)}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{errors.form ?? null}</ErrorText>
					<Button
						size="large"
						label={t(before ? 'expenses-recurring.form.save' : 'expenses-recurring.form.create')}
						busy={busy === 'save'}
						incomplete={amountCents === null || !description.trim()}
						onPress={() => void submit()}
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
					autoFocus={!start}
					value={amount}
					currency={currency}
					error={errors.amount ?? null}
					picture={expensePicture(description, category, locale)}
					share={own > 0 ? formatMoney(own, currency, { locale }) : null}
					onSubmitEditing={() => descriptionField.current?.focus()}
					onChangeText={(text) => enter({ amount: text }, 'amount', 'split')}
				/>
				<Field
					ref={descriptionField}
					error={errors.description ?? null}
					returnKeyType="done"
					label={t('expenses-recurring.form.description')}
					placeholder={t(`expenses-recurring.form.descriptionPlaceholder.${category}`)}
					value={description}
					onChangeText={(text) => enter({ description: text }, 'description')}
					maxLength={DESCRIPTION_MAX_LENGTH}
				/>
				{/* These have an answer already: the row says it, a tap changes it. */}
				<View
					onLayout={({ nativeEvent }) => {
						rowsTop.current = nativeEvent.layout.y;
					}}
				>
					<Fold field title={t('expenses-recurring.form.interval')} aside={everyText(months)}>
						<View
							accessibilityRole="radiogroup"
							style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 }}
						>
							{(intervals.includes(months) ? intervals : [months, ...intervals]).map((count) => (
								<Chip
									key={count}
									label={everyText(count)}
									selected={count === months}
									onPress={() => enter({ months: count })}
								/>
							))}
						</View>
					</Fold>
					<Fold
						field
						title={t(
							before ? 'expenses-recurring.form.nextDue' : 'expenses-recurring.form.firstDue',
						)}
						aside={dayLabel(day, t, today)}
					>
						<MonthPicker
							value={day}
							min={dayKeyOf(
								new Date(Date.parse(`${today}T12:00:00Z`) - MAX_PAST_DAYS * MS_PER_DAY),
								'UTC',
							)}
							onChange={(next) => enter({ day: next }, 'due')}
						/>
					</Fold>
					{missedBookings > 0 ? (
						<Spoken variant="meta" color="mutedForeground">
							{t('expenses-recurring.form.missedBookings', { count: missedBookings })}
						</Spoken>
					) : null}
					<ErrorText>{errors.due ?? null}</ErrorText>
					<Fold field title={t('expenses-recurring.form.paidBy')} aside={nameOf(payerId)}>
						<PayerPicker
							people={active}
							meId={flat.memberId}
							value={payerId}
							onChange={(id) => enter({ payerId: id }, 'split')}
						/>
					</Fold>
					<Fold
						field
						title={t('expenses-recurring.split.legend')}
						aside={
							mode === 'equal'
								? t('expenses-recurring.split.equalSummary', { count: taking })
								: t(`expenses-recurring.split.${mode}`)
						}
					>
						<RecurringSplitFields
							mode={mode}
							onMode={changeMode}
							people={candidates}
							included={(id) => participantIds?.includes(id) ?? true}
							onToggle={toggle}
							inputs={inputs}
							onInput={(id, text) => enter({ inputs: { ...inputs, [id]: text } }, 'split')}
							splits={splits}
							amountCents={amountCents}
							currency={currency}
						/>
					</Fold>
					<ErrorText>{errors.split ?? null}</ErrorText>
					<Fold
						field
						title={t('expenses-form.fields.category')}
						aside={t(`expenses.categories.${category}`)}
					>
						<CategoryPicker value={category} onChange={(next) => enter({ category: next })} />
					</Fold>
				</View>
			</ScrollView>
		</Sheet>
	);
}
