'use client';

import { ChevronDown, PieChart } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Checkbox } from '@/components/animate-ui/components/base/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { eurosToCents, parseEuroAmount } from '@/core/utils/amount';
import { formatEuroCents } from '@/core/utils/money';
import { meFirst } from '@/features/expenses/components/ledger/people-order';
import { isUnreadableShare, isUnreadableWeight } from '@/features/expenses/expense-split-input';
import type { RecurringFormState } from '@/features/expenses/hooks/use-recurring-form';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { ROW_FOCUS } from './SelectRow';

const AVATARS_SHOWN = 5;
const ERROR_ID = 'recurring-splits-error';

interface RecurringSplitFieldsProps {
	split: RecurringFormState['split'];
	/** Total for the live sum; null while the amount is invalid. */
	amountCents: number | null;
	disabled: boolean;
}

/** Who shares the cost: one row that opens into the member list with checks, weights or amounts. */
export function RecurringSplitFields({ split, amountCents, disabled }: RecurringSplitFieldsProps) {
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
	const euro = (cents: number) => formatEuroCents(cents, 'EUR', { locale });

	useEffect(() => {
		if (split.error) setOpen(true);
	}, [split.error]);

	const chosen = new Set(participantIds ?? candidates.map((member) => member.id));
	const takesPart = (id: string) => (mode === 'equal' ? chosen.has(id) : Boolean(manual[id]));
	const taking = candidates.filter((member) => takesPart(member.id));

	function toggle(memberId: string, checked: boolean): void {
		const next = new Set(chosen);
		if (checked) next.add(memberId);
		else next.delete(memberId);
		split.changeParticipants(next.size === candidates.length ? null : [...next]);
	}

	let hint = mode === 'shares' ? t('weightHint') : '';
	if (mode === 'manual') {
		// Unreadable amounts count as zero here; saving reports them.
		const sumCents = Object.values(manual).reduce((sum, raw) => {
			const euros = parseEuroAmount(raw, locale);
			return euros === null ? sum : sum + eurosToCents(euros);
		}, 0);
		hint =
			amountCents === null
				? t('sumHintNoTotal')
				: t('sumHint', {
						sum: euro(sumCents),
						total: euro(amountCents),
						state: sumCents === amountCents ? 'match' : sumCents < amountCents ? 'short' : 'over',
						amount: euro(Math.abs(amountCents - sumCents)),
					});
	}

	return (
		<FieldSet
			disabled={disabled}
			className="gap-0"
			data-invalid={Boolean(split.error)}
			aria-describedby={split.error ? ERROR_ID : undefined}
		>
			<legend className="sr-only">{t('legend')}</legend>
			<DetailRow icon={PieChart} label={t('legend')} className={ROW_FOCUS}>
				<span aria-hidden className="flex pl-2">
					{taking.slice(0, AVATARS_SHOWN).map((member) => (
						<span key={member.id} className="-ml-2 rounded-full bg-popover p-0.5">
							<MemberAvatar name={member.name} size={26} />
						</span>
					))}
				</span>
				<span>{mode === 'equal' ? t('equalSummary', { count: taking.length }) : t(mode)}</span>
				<button
					type="button"
					aria-expanded={open}
					aria-label={t('open')}
					onClick={() => setOpen((current) => !current)}
					className="flex items-center outline-none after:absolute after:inset-0 after:content-['']"
				>
					<ChevronDown
						aria-hidden
						className={cn(
							'size-4.5 text-muted-foreground motion-safe:transition-transform',
							open && 'rotate-180',
						)}
					/>
				</button>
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
					{hint && <FieldDescription className="pt-1">{hint}</FieldDescription>}
					{split.error && (
						<FieldError id={ERROR_ID} className="scroll-mt-4 scroll-mb-32">
							{message(split.error)}
						</FieldError>
					)}
					<fieldset aria-label={tForm('participantsAria')} className="flex min-w-0 flex-col">
						{candidates.map((member, index) => {
							const self = member.id === identity.memberId ? 'yes' : 'no';
							const cents = split.preview?.find(
								(share) => share.debtorMemberId === member.id,
							)?.amountCents;
							const invalid =
								Boolean(split.error) &&
								(mode === 'shares'
									? isUnreadableWeight(manual[member.id])
									: isUnreadableShare(manual[member.id], locale));
							const fieldId = `recurring-${
								mode === 'equal' ? 'participant' : mode === 'shares' ? 'weight' : 'share'
							}-${member.id}`;
							return (
								<Field
									key={member.id}
									orientation="horizontal"
									className="min-h-14 flex-wrap gap-x-3 gap-y-1 py-1"
								>
									<MemberAvatar name={member.name} size={36} />
									<FieldLabel
										htmlFor={fieldId}
										className="min-w-[6ch] flex-1 text-body font-medium break-words"
									>
										{self === 'yes' ? tFields('you') : member.name}
									</FieldLabel>
									{mode !== 'manual' && cents !== undefined && takesPart(member.id) && (
										<span className="text-body whitespace-nowrap text-muted-foreground">
											{euro(cents)}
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
										<span className="relative">
											<Input
												id={fieldId}
												type="text"
												inputMode={mode === 'shares' ? 'numeric' : 'decimal'}
												maxLength={mode === 'shares' ? 1 : undefined}
												value={manual[member.id] ?? ''}
												onChange={(event) => split.changeManual(member.id, event.target.value)}
												placeholder={mode === 'shares' ? '0' : t('sharePlaceholder')}
												enterKeyHint={index === candidates.length - 1 ? 'done' : 'next'}
												aria-label={
													mode === 'shares'
														? tForm('weightAria', { self, name: member.name })
														: tForm('shareAria', { self, name: member.name, currency: 'EUR' })
												}
												aria-invalid={invalid}
												aria-describedby={invalid ? ERROR_ID : undefined}
												className={cn(
													'h-11 border-transparent bg-secondary font-semibold',
													mode === 'shares' ? 'w-14 px-2 text-center' : 'w-32 pr-8 text-right',
												)}
											/>
											{mode === 'manual' && (
												<span
													aria-hidden
													className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground"
												>
													€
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
