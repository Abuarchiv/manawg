'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type Dispatch, type SetStateAction, useEffect, useRef } from 'react';
import { FieldDescription, FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { FormDisclosure } from '@/components/wg/FormDisclosure';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { Member } from '@/components/wg/WgContextProvider';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { currencySign, formatMoney } from '@/core/utils/money';
import { shareFieldStyle } from '@/features/expenses/components/AmountInput';
import type { SplitMode } from '@/features/expenses/expense-form-draft';
import {
	defaultShareWeights,
	isUnreadableShare,
	isUnreadableWeight,
} from '@/features/expenses/expense-split-input';
import type { ExpenseSplitShare } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';
import { SplitFaces } from './SplitFaces';
import { shareFieldId } from './save-blocker';
import { typedAmount } from './typed-amount';

const ERROR_ID = 'expense-splits-error';
const HINT_ID = 'expense-splits-hint';
const MODES = ['equal', 'shares', 'manual'] as const;
/** The fields have unfolded, so the end of the row can be reached by scrolling. */
const UNFOLDED_MS = 260;

interface ExpenseSplitRowProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	members: Member[];
	splitCandidates: Member[];
	splitMode: SplitMode;
	setSplitMode: (mode: SplitMode) => void;
	/** Typed amounts per member, or their weights in a split by shares. */
	manualSplits: Record<string, string>;
	setManualSplits: Dispatch<SetStateAction<Record<string, string>>>;
	participantIds: string[] | null;
	setParticipantIds: (ids: string[] | null) => void;
	/** What would be saved right now; null while the form does not add up. */
	previewSplits: readonly ExpenseSplitShare[] | null;
	identityMemberId: string;
	error: string | undefined;
	onClearError: () => void;
	currency: string;
	isEditingExpense: boolean;
	disabled: boolean;
}

/** Who shares the expense and how. Equal needs no more than the faces; the rest opens a field per person. */
export function ExpenseSplitRow({
	open,
	onOpenChange,
	members,
	splitCandidates,
	splitMode,
	setSplitMode,
	manualSplits,
	setManualSplits,
	participantIds,
	setParticipantIds,
	previewSplits,
	identityMemberId,
	error,
	onClearError,
	currency,
	isEditingExpense,
	disabled,
}: ExpenseSplitRowProps) {
	const locale = useLocale();
	const t = useTranslations('expenses-form.split');
	const tFields = useTranslations('expenses-form.fields');
	const rowRef = useRef<HTMLDivElement>(null);
	const shownRef = useRef({ open, splitMode });
	// The fields unfold below the edge of the sheet: the row moves up and makes room for them.
	useEffect(() => {
		const before = shownRef.current;
		shownRef.current = { open, splitMode };
		if (!open || (before.open && before.splitMode === splitMode)) return;
		const timer = window.setTimeout(() => {
			// A field that already has the focus was scrolled to on its own.
			if (rowRef.current?.contains(document.activeElement?.closest('[data-split-row]') ?? null)) {
				return;
			}
			const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			rowRef.current?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
		}, UNFOLDED_MS);
		return () => window.clearTimeout(timer);
	}, [open, splitMode]);
	// A share of someone who moved out stays as it is, which only typed amounts can express.
	const hasLockedShare = isEditingExpense && splitCandidates.some((member) => !member.active);
	const byWeight = splitMode === 'shares';
	const unreadable = splitCandidates
		.filter((member) =>
			byWeight
				? isUnreadableWeight(manualSplits[member.id])
				: isUnreadableShare(manualSplits[member.id], currency, locale),
		)
		.map((member) => member.id);
	// Without an unreadable field nothing is entered: the first field stands for it.
	const marks = (id: string) =>
		Boolean(error) &&
		(unreadable.length > 0 ? unreadable.includes(id) : id === splitCandidates[0]?.id);

	function changeMode(value: SplitMode): void {
		onClearError();
		// The fields hold weights in one mode and amounts in the other.
		if (value === 'shares' && splitMode !== 'shares') {
			setManualSplits(defaultShareWeights(members, participantIds));
		} else if (value !== 'shares' && splitMode === 'shares') {
			setManualSplits({});
		}
		setSplitMode(value);
	}

	function changeField(id: string, value: string): void {
		setManualSplits((previous) => ({ ...previous, [id]: value }));
		onClearError();
	}

	// Alone in the flat there is nobody to share with.
	if (splitCandidates.length < 2 && splitMode === 'equal') {
		return <p className="pb-4 text-sm text-pretty text-muted-foreground">{t('alone')}</p>;
	}
	return (
		<div ref={rowRef} className="flex scroll-mt-3 flex-col gap-1 pb-4">
			<FormDisclosure
				label={t('toggleAria')}
				value={t(splitMode)}
				open={open}
				onOpenChange={onOpenChange}
				disabled={disabled}
			>
				<fieldset disabled={disabled} className="flex min-w-0 flex-col gap-3">
					<ToggleGroup
						variant="segmented"
						value={[splitMode]}
						onValueChange={(values) => {
							const mode = MODES.find((value) => value === values[0]);
							if (mode) changeMode(mode);
						}}
						aria-label={t('toggleAria')}
					>
						{MODES.map((mode) => (
							<ToggleGroupItem
								key={mode}
								value={mode}
								disabled={hasLockedShare && mode !== 'manual'}
								aria-label={t(`${mode}Aria`)}
								aria-describedby={hasLockedShare ? HINT_ID : undefined}
								// All three in one row on the smallest phones.
								className="max-[350px]:px-1.5 max-[350px]:text-[0.8125rem]"
							>
								{t(mode)}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
					{hasLockedShare && <FieldDescription id={HINT_ID}>{t('lockedHint')}</FieldDescription>}
					{error && (
						<FieldError id={ERROR_ID} className="scroll-mt-4">
							{error}
						</FieldError>
					)}
					{splitMode !== 'equal' && (
						<div className="flex flex-col">
							{splitCandidates.map((member, index) => {
								const id = shareFieldId(splitMode, member.id);
								const share = previewSplits?.find((split) => split.debtorMemberId === member.id);
								const self = member.id === identityMemberId ? 'yes' : 'no';
								const movedOut = isEditingExpense && !member.active;
								const invalid = marks(member.id);
								return (
									<div
										key={member.id}
										data-split-row
										className="flex min-h-13 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1.5"
									>
										<MemberAvatar name={member.name} size={40} />
										<label
											htmlFor={id}
											className="min-w-[min(100%,6ch)] flex-1 text-body font-medium [overflow-wrap:anywhere]"
										>
											{self === 'yes' ? tFields('you') : member.name}
											{movedOut && (
												<span className="ml-1 text-meta font-normal text-muted-foreground">
													{t('movedOut')}
												</span>
											)}
											{byWeight && share && (
												<span className="block text-meta font-normal text-muted-foreground">
													{formatMoney(share.amountCents, currency, { locale })}
												</span>
											)}
										</label>
										<span className="relative ml-auto max-w-full">
											<Input
												id={id}
												type="text"
												inputMode={byWeight ? 'numeric' : 'decimal'}
												maxLength={byWeight ? 1 : undefined}
												value={manualSplits[member.id] ?? ''}
												onChange={(event) => {
													const { value } = event.target;
													const previous = manualSplits[member.id] ?? '';
													changeField(
														member.id,
														byWeight
															? value.replace(/\D/g, '')
															: typedAmount(value, previous, currency, locale),
													);
												}}
												onBlur={(event) => {
													if (byWeight) return;
													const amount = parseAmount(event.target.value, currency, locale);
													if (amount === null) return;
													const formatted = formatAmountInput(amount, currency, locale);
													setManualSplits((previous) => ({ ...previous, [member.id]: formatted }));
												}}
												placeholder={byWeight ? '0' : formatAmountInput(0, currency, locale)}
												disabled={disabled || movedOut}
												enterKeyHint={index === splitCandidates.length - 1 ? 'done' : 'next'}
												aria-label={
													byWeight
														? t('weightAria', { self, name: member.name })
														: t(movedOut ? 'shareAriaMovedOut' : 'shareAria', {
																self,
																name: member.name,
																currency,
															})
												}
												aria-invalid={invalid ? true : undefined}
												aria-describedby={invalid ? ERROR_ID : undefined}
												className={cn(
													'h-12 max-w-full text-lg font-semibold focus-visible:ring-inset aria-invalid:ring-inset',
													byWeight ? 'w-16 px-2 text-center' : 'text-right',
												)}
												style={
													byWeight
														? undefined
														: shareFieldStyle(currencySign(currency, locale).sign, 8)
												}
											/>
											{!byWeight && (
												<span
													aria-hidden
													className="pointer-events-none absolute inset-y-0 right-4 flex items-center font-medium text-muted-foreground"
												>
													{currencySign(currency, locale).sign}
												</span>
											)}
										</span>
									</div>
								);
							})}
							{!error && (
								<FieldDescription className="pt-2">
									{byWeight
										? t('weightHint')
										: t('zeroHint', { zero: formatMoney(0, currency, { locale }) })}
								</FieldDescription>
							)}
						</div>
					)}
				</fieldset>
			</FormDisclosure>
			{/* The open fields name everyone themselves. */}
			{(splitMode === 'equal' || !open) && (
				<SplitFaces
					members={splitCandidates}
					identityMemberId={identityMemberId}
					participantIds={participantIds}
					onChange={
						splitMode === 'equal'
							? (ids) => {
									onClearError();
									setParticipantIds(ids);
								}
							: undefined
					}
					splits={previewSplits}
					currency={currency}
					disabled={disabled}
				/>
			)}
		</div>
	);
}
