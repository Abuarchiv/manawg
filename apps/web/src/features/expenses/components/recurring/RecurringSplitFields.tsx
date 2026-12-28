'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { DetailRow, ROW_FOCUS } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { currencySign, formatMoney } from '@/core/utils/money';
import { shareFieldStyle } from '@/features/expenses/components/AmountInput';
import { meFirst } from '@/features/expenses/components/ledger/people-order';
import { isUnreadableShare, isUnreadableWeight } from '@/features/expenses/expense-split-input';
import type { RecurringFormState } from '@/features/expenses/hooks/use-recurring-form';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

const AVATARS_SHOWN = 5;
const ERROR_ID = 'recurring-splits-error';

/** The people appear below the fold: a tap on the row or on a mode shows them. */
function bringIntoView(people: HTMLElement | null): void {
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	people?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}

interface RecurringSplitFieldsProps {
	split: RecurringFormState['split'];
	/** Total for the live sum; null while the amount is invalid. */
	amountCents: number | null;
	currency: string;
	disabled: boolean;
}

/** Who shares the cost: one row that opens into the member list with checks, weights or amounts. */
export function RecurringSplitFields({
	split,
	amountCents,
	currency,
	disabled,
}: RecurringSplitFieldsProps) {
	const t = useTranslations('expenses-recurring.split');
	const tForm = useTranslations('expenses-form.split');
	const tFields = useTranslations('expenses-form.fields');
	const message = useMessage();
	const locale = useLocale();
	const [open, setOpen] = useState(false);
	const { identity } = useWg();
	const { mode, manual, participantIds } = split;
	const candidates = meFirst(
		split.candidates,
		(member) => member.id,
		split.candidates.map((member) => member.id),
		identity.memberId,
	);
	const money = (cents: number) => formatMoney(cents, currency, { locale });
	const rootRef = useRef<HTMLFieldSetElement>(null);

	// A split that does not add up opens the row and leads to its first field, once per try to save.
	const ledTo = useRef<typeof split.error>(null);
	useEffect(() => {
		if (!split.error || ledTo.current === split.error) return;
		if (!open) {
			setOpen(true);
			return;
		}
		ledTo.current = split.error;
		const root = rootRef.current;
		const field =
			root?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? root?.querySelector('input');
		field?.focus({ preventScroll: true });
		bringIntoView(root?.querySelector('fieldset') ?? null);
	}, [split.error, open]);

	const chosen = new Set(participantIds ?? candidates.map((member) => member.id));
	const takesPart = (id: string) => (mode === 'equal' ? chosen.has(id) : Boolean(manual[id]));
	const taking = candidates.filter((member) => takesPart(member.id));

	function toggle(memberId: string, checked: boolean): void {
		const next = new Set(chosen);
		if (checked) next.add(memberId);
		else next.delete(memberId);
		split.changeParticipants(next.size === candidates.length ? null : [...next]);
	}

	const unreadable = (id: string) =>
		mode === 'shares'
			? isUnreadableWeight(manual[id])
			: isUnreadableShare(manual[id], currency, locale);

	let hint = mode === 'shares' ? t('weightHint') : '';
	if (mode === 'manual') {
		// Unreadable amounts count as zero here; saving reports them.
		const sumCents = Object.values(manual).reduce(
			(sum, raw) => sum + (parseAmount(raw, currency, locale) ?? 0),
			0,
		);
		hint =
			amountCents === null
				? t('sumHintNoTotal')
				: t('sumHint', {
						sum: money(sumCents),
						total: money(amountCents),
						state: sumCents === amountCents ? 'match' : sumCents < amountCents ? 'short' : 'over',
						amount: money(Math.abs(amountCents - sumCents)),
					});
	}
	// The sum already says what is wrong, unless an amount cannot be read.
	const sumTells = mode === 'manual' && !candidates.some((member) => unreadable(member.id));
	const problem = split.error && (sumTells ? hint : message(split.error));

	return (
		<FieldSet
			ref={rootRef}
			disabled={disabled}
			className="gap-0"
			data-invalid={Boolean(split.error)}
			aria-describedby={split.error ? ERROR_ID : undefined}
		>
			<legend className="sr-only">{t('legend')}</legend>
			<DetailRow label={t('legend')} className={ROW_FOCUS}>
				<span aria-hidden className="flex pl-2 @max-[16rem]:hidden">
					{taking.slice(0, AVATARS_SHOWN).map((member) => (
						<span key={member.id} className="-ml-2 rounded-full bg-popover p-0.5">
							<MemberAvatar name={member.name} size={32} />
						</span>
					))}
				</span>
				<span>{mode === 'equal' ? t('equalSummary', { count: taking.length }) : t(mode)}</span>
				<button
					type="button"
					tabIndex={0}
					aria-expanded={open}
					aria-label={t('open')}
					onClick={() => setOpen((current) => !current)}
					className="absolute inset-0 outline-none"
				/>
			</DetailRow>
			{open && (
				<div className="flex flex-col gap-2 pt-4">
					<ToggleGroup
						variant="segmented"
						value={[mode]}
						onValueChange={(values) => {
							const value = values[0];
							if (value === 'equal' || value === 'manual' || value === 'shares')
								split.changeMode(value);
						}}
						aria-label={t('modeLabel')}
					>
						{(['equal', 'shares', 'manual'] as const).map((value) => (
							// Less padding than the default: the three words share one row on a narrow phone.
							<ToggleGroupItem key={value} value={value} className="px-1.5">
								{t(value)}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
					{hint && hint !== problem && <FieldDescription className="pt-1">{hint}</FieldDescription>}
					<FieldError id={ERROR_ID} className="pt-1">
						{problem}
					</FieldError>
					<fieldset
						// New for every mode, so each of them brings its fields into view.
						key={mode}
						ref={bringIntoView}
						aria-label={tForm('participantsAria')}
						className="flex min-w-0 flex-col"
					>
						{candidates.map((member, index) => {
							const self = member.id === identity.memberId ? 'yes' : 'no';
							const cents = split.preview?.find(
								(share) => share.debtorMemberId === member.id,
							)?.amountCents;
							const invalid = Boolean(split.error) && unreadable(member.id);
							const fieldId = `recurring-${
								mode === 'equal' ? 'participant' : mode === 'shares' ? 'weight' : 'share'
							}-${member.id}`;
							return (
								<Field
									key={member.id}
									orientation="horizontal"
									className="min-h-12 flex-wrap gap-x-3 gap-y-1 py-1"
								>
									<MemberAvatar name={member.name} size={32} />
									<FieldLabel
										htmlFor={fieldId}
										className="min-w-[6ch] flex-1 text-body font-medium break-words"
									>
										{self === 'yes' ? tFields('you') : member.name}
									</FieldLabel>
									{mode !== 'manual' && cents !== undefined && takesPart(member.id) && (
										<span className="text-body whitespace-nowrap text-muted-foreground">
											{money(cents)}
										</span>
									)}
									{mode === 'equal' ? (
										<Checkbox
											id={fieldId}
											className="relative after:absolute after:-inset-3"
											checked={chosen.has(member.id)}
											onCheckedChange={(next) => toggle(member.id, next === true)}
											// The last person stays checked: somebody has to carry the cost.
											disabled={disabled || (chosen.has(member.id) && chosen.size === 1)}
										/>
									) : (
										<span className="relative max-w-full">
											<Input
												id={fieldId}
												type="text"
												inputMode={mode === 'shares' ? 'numeric' : 'decimal'}
												maxLength={mode === 'shares' ? 1 : undefined}
												value={manual[member.id] ?? ''}
												onChange={(event) => split.changeManual(member.id, event.target.value)}
												placeholder={
													mode === 'shares' ? '0' : formatAmountInput(0, currency, locale)
												}
												enterKeyHint={index === candidates.length - 1 ? 'done' : 'next'}
												aria-label={
													mode === 'shares'
														? tForm('weightAria', { self, name: member.name })
														: tForm('shareAria', { self, name: member.name, currency })
												}
												aria-invalid={invalid}
												aria-describedby={invalid ? ERROR_ID : undefined}
												className={cn(
													'h-11 font-semibold',
													mode === 'shares' ? 'w-14 px-2 text-center' : 'max-w-full text-right',
												)}
												style={
													mode === 'shares'
														? undefined
														: shareFieldStyle(currencySign(currency, locale).sign, 8.5)
												}
											/>
											{mode === 'manual' && (
												<span
													aria-hidden
													className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground"
												>
													{currencySign(currency, locale).sign}
												</span>
											)}
										</span>
									)}
								</Field>
							);
						})}
					</fieldset>
				</div>
			)}
		</FieldSet>
	);
}
