import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import type { RecurringExpense, RecurringSplit } from '@/features/expenses/expense-types';
import { recurringSaveError } from '@/features/expenses/recurring-errors';
import type { MissingTemplate } from '@/features/expenses/recurring-missing';
import { listFormat } from '@/shared/i18n/intl';
import type { Message } from '@/shared/i18n/message';
import { ExpenseSheet, useCloseSheet } from '~/components/expense-sheet';
import { RowSwitch } from '~/components/row-switch';
import { useSnackbar } from '~/components/snackbar';
import { ThingTile } from '~/components/thing';
import { Button, ErrorText, Row, Typography } from '~/components/ui';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useLeftOut } from '~/lib/recurring-hints';
import { FACE } from '~/lib/theme';
import { useIsOpen } from '~/lib/use-is-open';
import { useRecurringActions } from '~/lib/use-recurring-actions';

type Entry = MissingTemplate<RecurringExpense>;

/** Takes people who moved in later into the fixed costs they are missing from. */
export default function RecurringShares() {
	const t = useT();
	const show = useSnackbar();
	const close = useCloseSheet();
	const isOpen = useIsOpen();
	const { find } = usePeople();
	const { takeIn, busy } = useRecurringActions();
	const { entries: current, leaveAsIs } = useLeftOut();
	// The list stands still while it is saved one by one, and while the sheet slides away.
	const [entries, setEntries] = useState(current);
	if (
		busy === null &&
		current.length > 0 &&
		current.map(keyOf).join() !== entries.map(keyOf).join()
	) {
		setEntries(current);
	}
	const [skipped, setSkipped] = useState<readonly string[]>([]);
	const [error, setError] = useState<string | null>(null);
	// Nothing left to decide: put away, changed by hand in the form above, or by someone else.
	const focused = useIsFocused();
	const settled = busy === null && current.length === 0;
	useEffect(() => {
		if (!focused || !settled || !isOpen()) return;
		// What could not be saved because it is gone is said on the page below.
		if (error) show({ text: error });
		close();
	}, [focused, settled, error, show, close, isOpen]);
	const nameOf = (id: string) => find(id)?.name ?? '';
	const chosen = entries.filter(({ template, splits }) => splits && !skipped.includes(template.id));
	const missing = [...new Set(entries.flatMap((entry) => entry.missing))];

	async function add() {
		setError(null);
		const added = [...new Set(chosen.flatMap((entry) => entry.missing))].map(nameOf);
		const code = await takeIn(chosen);
		if (code) {
			const text = t(recurringSaveError(code, 'updated'));
			return isOpen() ? setError(text) : show({ text });
		}
		close();
		show({
			text: t('expenses-recurring.missing.added', {
				names: listFormat(locale).format(added),
				count: added.length,
			}),
		});
	}

	return (
		<ExpenseSheet title={t('expenses-recurring.missing.title')}>
			<Typography color="mutedForeground">{t('expenses-recurring.missing.hint')}</Typography>
			<View style={{ gap: 8 }}>
				{entries.map((entry) => (
					<Line
						key={entry.template.id}
						entry={entry}
						nameOf={nameOf}
						checked={!skipped.includes(entry.template.id)}
						disabled={busy !== null}
						onChange={() =>
							setSkipped((before) =>
								before.includes(entry.template.id)
									? before.filter((id) => id !== entry.template.id)
									: [...before, entry.template.id],
							)
						}
					/>
				))}
			</View>
			<View style={{ gap: 12 }}>
				<ErrorText>{error}</ErrorText>
				{entries.some((entry) => entry.splits) ? (
					<Button
						size="large"
						label={t('expenses-recurring.missing.add', {
							count: missing.length,
							name: nameOf(missing[0] ?? ''),
						})}
						busy={busy !== null}
						disabled={chosen.length === 0}
						onPress={() => void add()}
					/>
				) : null}
				<Button
					variant="plain"
					label={t('expenses-recurring.missing.leave')}
					disabled={busy !== null}
					onPress={leaveAsIs}
				/>
			</View>
		</ExpenseSheet>
	);
}

/** A booking moves the due day without counting as a change, and the server compares both. */
const keyOf = ({ template, missing }: Entry) =>
	[template.id, template.updatedAt, template.nextDueAt, ...missing].join(':');

/** One fixed cost with what each person carries after it and before. */
function Line({
	entry: { template, splits },
	nameOf,
	checked,
	disabled,
	onChange,
}: {
	entry: Entry;
	nameOf: (id: string) => string;
	checked: boolean;
	disabled: boolean;
	onChange: () => void;
}) {
	const t = useT();
	const router = useRouter();
	const { description, amountCents, currency, intervalMonths } = template;
	const money = (cents: number) => formatMoney(cents, currency, { locale });
	const changes = splits
		? shareChanges(template.splits, splits, nameOf, money).map((change) => t(change))
		: [t('expenses-recurring.missing.custom')];
	return (
		<Row
			{...(splits ? { checked, disabled, onPress: onChange } : {})}
			style={{ alignItems: 'flex-start', paddingVertical: 8 }}
		>
			<ThingTile thing={expensePicture(description, template.category, locale)} size={FACE.row} />
			<View style={{ flex: 1, minWidth: 0 }}>
				<Typography variant="strong">{description}</Typography>
				<Typography variant="meta" color="mutedForeground">
					{`${money(amountCents)} ${t('expenses-recurring.row.interval', { months: intervalMonths })}`}
				</Typography>
				{changes.map((change) => (
					<Typography key={change} variant="meta">
						{change}
					</Typography>
				))}
				{splits ? null : (
					<Button
						variant="secondary"
						label={t('expenses-recurring.missing.edit')}
						onPress={() =>
							router.navigate({ pathname: '/new-recurring', params: { id: template.id } })
						}
						style={{ alignSelf: 'flex-start', marginTop: 8 }}
					/>
				)}
			</View>
			{splits ? <RowSwitch value={checked} disabled={disabled} /> : null}
		</Row>
	);
}

/** "Each pays x instead of y"; person by person when the shares differ by more than a cent. */
function shareChanges(
	before: RecurringSplit[],
	after: RecurringSplit[],
	nameOf: (id: string) => string,
	money: (cents: number) => string,
): Message[] {
	const span = (splits: RecurringSplit[]): string | Message | null => {
		const cents = splits.map((split) => split.amountCents);
		const low = Math.min(...cents);
		const high = Math.max(...cents);
		if (high - low > 1) return null;
		return low === high
			? money(low)
			: { key: 'expenses-recurring.missing.range', values: { low: money(low), high: money(high) } };
	};
	const was = span(before);
	const will = span(after);
	if (was && will) {
		return [{ key: 'expenses-recurring.missing.each', values: { after: will, before: was } }];
	}
	return after.map(({ debtorMemberId, amountCents }): Message => {
		const old = before.find((split) => split.debtorMemberId === debtorMemberId);
		const name = nameOf(debtorMemberId);
		return old
			? {
					key: 'expenses-recurring.missing.person',
					values: { name, after: money(amountCents), before: money(old.amountCents) },
				}
			: {
					key: 'expenses-recurring.missing.newPerson',
					values: { name, after: money(amountCents) },
				};
	});
}
