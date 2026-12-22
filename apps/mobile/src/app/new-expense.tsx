import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { formatEuroCents } from '@/core/utils/money';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/features/expenses/expense-categories';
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
import { useSnackbar } from '~/components/snackbar';
import { Button, Chip, ErrorText, Field, Typography } from '~/components/ui';
import { api, errorCode } from '~/lib/api';
import { locale, useT } from '~/lib/i18n';
import { flatKey, flatPath, useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

export default function NewExpense() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const expenses = useExpenses().data?.expenses ?? [];
	const members = useMembers().data?.members.filter((member) => member.active) ?? [];

	const [description, setDescription] = useState('');
	const [amount, setAmount] = useState('');
	const [payerId, setPayerId] = useState(flat.memberId);
	const [excluded, setExcluded] = useState<readonly string[]>([]);
	const [chosenCategory, setChosenCategory] = useState<ExpenseCategory | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	const category =
		chosenCategory ??
		resolveDefaultCategory({ description, expenses, memberId: flat.memberId, lastCategory: null });
	const participants = members.filter((member) => !excluded.includes(member.id));
	const euros = parseEuroAmount(amount, locale);
	const amountCents = euros === null ? 0 : eurosToCents(euros);

	async function save() {
		if (!description.trim()) return setError(t('expenses-form.validation.description'));
		if (amountCents < AMOUNT_MIN_CENTS || amountCents > AMOUNT_MAX_CENTS) {
			return setError(t(amountError(euros, amount)));
		}
		// The rotation moves the leftover cent on from one expense to the next, as in the web app.
		const splits = buildEqualSplits(
			amountCents,
			participants.map((member) => member.id),
			expenses.length,
		);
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
		<KeyboardAvoidingView
			style={{ flex: 1 }}
			behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			keyboardVerticalOffset={64}
		>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 20 }}
			>
				<Field
					label={t('expenses-form.fields.amount')}
					placeholder={t('expenses-form.fields.amountPlaceholder')}
					value={amount}
					onChangeText={(text) => {
						setAmount(text);
						setError(null);
					}}
					keyboardType="decimal-pad"
					autoFocus
					style={{ fontSize: 28, minHeight: 60, fontVariant: ['tabular-nums'] }}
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
				/>
				<Choice label={t('expenses-form.fields.paidBy')}>
					{members.map((member) => (
						<Chip
							key={member.id}
							label={member.name}
							selected={member.id === payerId}
							onPress={() => setPayerId(member.id)}
						/>
					))}
				</Choice>
				<Choice label={t('expenses-form.split.participantsAria')}>
					{members.map((member) => (
						<Chip
							key={member.id}
							role="checkbox"
							label={member.name}
							selected={!excluded.includes(member.id)}
							onPress={() => toggleParticipant(member.id)}
						/>
					))}
				</Choice>
				{amountCents > 0 && participants.length > 1 ? (
					<Typography variant="meta" color="mutedForeground">
						{t('native.each', {
							amount: formatEuroCents(amountCents / participants.length, 'EUR', { locale }),
						})}
					</Typography>
				) : null}
				<Choice label={t('expenses-form.fields.category')}>
					{EXPENSE_CATEGORIES.map((code) => (
						<Chip
							key={code}
							label={t(`expenses.categories.${code}`)}
							selected={code === category}
							onPress={() => setChosenCategory(code)}
						/>
					))}
				</Choice>
				<ErrorText>{error}</ErrorText>
				<Button
					label={t('expenses-form.submit.save')}
					busy={busy}
					disabled={members.length === 0}
					onPress={() => void save()}
				/>
			</ScrollView>
		</KeyboardAvoidingView>
	);
}

function Choice({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<View style={{ gap: 8 }}>
			<Typography variant="meta" style={{ fontWeight: '500' }}>
				{label}
			</Typography>
			<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
		</View>
	);
}
