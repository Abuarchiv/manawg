import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView } from 'react-native';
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
import { expenseSaveError } from '@/features/expenses/expense-errors';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import { buildEqualSplits } from '@/features/expenses/split-math';
import {
	AmountInput,
	CategoryPicker,
	Labelled,
	ParticipantRow,
	PayerPicker,
} from '~/components/expense-form';
import { useSnackbar } from '~/components/snackbar';
import { Button, Card, ErrorText, Field } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { locale, useT } from '~/lib/i18n';
import { guessCategory } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { flatKey, flatPath, useExpenses } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';
import { useIdempotent } from '~/lib/use-idempotent';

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

	const [description, setDescription] = useState('');
	const [amount, setAmount] = useState('');
	const [payerId, setPayerId] = useState(flat.memberId);
	const [excluded, setExcluded] = useState<readonly string[]>([]);
	const [chosenCategory, setChosenCategory] = useState<ExpenseCategory | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const known = resolveDefaultCategory({
		description,
		expenses,
		memberId: flat.memberId,
		lastCategory: null,
	});
	const category = chosenCategory ?? (known === 'other' ? guessCategory(description) : known);
	const participants = members.filter((member) => !excluded.includes(member.id));
	const euros = parseEuroAmount(amount, locale);
	const amountCents = euros === null ? 0 : eurosToCents(euros);

	// The rotation moves the leftover cent on from one expense to the next, as in the web app.
	const splits =
		participants.length === 0
			? []
			: buildEqualSplits(
					amountCents,
					participants.map((member) => member.id),
					expenses.length,
				);

	async function save() {
		// A notice from the screen below would cover the error above the button.
		show(null);
		if (!description.trim()) return setError(t('expenses-form.validation.description'));
		if (amountCents < AMOUNT_MIN_CENTS || amountCents > AMOUNT_MAX_CENTS) {
			return setError(t(amountError(euros, amount)));
		}
		if (!checkPaidByGuard(payerId, flat.memberId, splits).ok) {
			return setError(t(expenseSaveError('paid_by_must_include_caller')));
		}
		const body = {
			description: description.trim(),
			amountCents,
			currency: 'EUR',
			category,
			paidByMemberId: payerId,
			splits,
		};
		setBusy(true);
		setError(null);
		try {
			await idempotent('create', JSON.stringify(body), (idempotencyKey) =>
				api(flatPath(flat, 'expenses'), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			void client.invalidateQueries({ queryKey: flatKey(flat, 'expenses') });
			void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
			router.back();
			show({ text: t('expenses-form.notices.saved') });
		} catch (cause) {
			setError(t(expenseSaveError(errorCode(cause))));
			setBusy(false);
		}
	}

	function toggleParticipant(id: string) {
		if (excluded.includes(id)) setExcluded(excluded.filter((other) => other !== id));
		else if (participants.length > 1) setExcluded([...excluded, id]);
	}

	return (
		<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={64}>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 24 }}
			>
				<AmountInput
					value={amount}
					onChangeText={(text) => {
						setAmount(text);
						setError(null);
					}}
				/>
				<Field
					label={t('expenses-form.fields.description')}
					placeholder={t('expenses-form.fields.descriptionPlaceholder')}
					value={description}
					onChangeText={(text) => {
						setDescription(text);
						setError(null);
					}}
					maxLength={DESCRIPTION_MAX_LENGTH}
					style={{ backgroundColor: colors.card }}
				/>
				<Labelled label={t('expenses-form.fields.paidBy')}>
					<PayerPicker people={members} value={payerId} onChange={setPayerId} />
				</Labelled>
				<Labelled label={t('native.sharedWith')}>
					<Card>
						{members.map((member, index) => (
							<ParticipantRow
								key={member.id}
								person={member}
								first={index === 0}
								included={!excluded.includes(member.id)}
								cents={splits.find((split) => split.debtorMemberId === member.id)?.amountCents ?? 0}
								onToggle={() => toggleParticipant(member.id)}
							/>
						))}
					</Card>
				</Labelled>
				<CategoryPicker value={category} onChange={setChosenCategory} />
			</ScrollView>
			<SafeAreaView
				edges={['bottom']}
				style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 12 }}
			>
				<ErrorText>{error}</ErrorText>
				<Button
					label={t('expenses-form.submit.save')}
					busy={busy}
					disabled={members.length === 0}
					onPress={() => void save()}
				/>
			</SafeAreaView>
		</KeyboardAvoidingView>
	);
}
