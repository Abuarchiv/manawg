'use client';

import { useTranslations } from 'next-intl';
import { FieldDescription, FieldError } from '@/components/ui/field';
import { DayRow } from '@/components/wg/DayRow';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SelectRow } from '@/components/wg/SelectRow';
import type { Member } from '@/components/wg/WgContextProvider';
import { todayInputValue } from '@/core/utils/local-date';

interface ExpenseDatePayerRowsProps {
	occurredOn: string;
	setOccurredOn: (value: string) => void;
	dateError: string | undefined;
	paidByMemberId: string;
	setPaidByMemberId: (id: string) => void;
	payerOptions: Member[];
	identityMemberId: string;
	/** The payer of a saved expense is fixed. */
	payerLocked: boolean;
	disabled: boolean;
}

/** By whom and on which day it was paid. The native controls lie invisibly over their rows. */
export function ExpenseDatePayerRows({
	occurredOn,
	setOccurredOn,
	dateError,
	paidByMemberId,
	setPaidByMemberId,
	payerOptions,
	identityMemberId,
	payerLocked,
	disabled,
}: ExpenseDatePayerRowsProps) {
	const t = useTranslations('expenses-form.fields');
	const payer = payerOptions.find((member) => member.id === paidByMemberId);
	const face = payer && (
		<>
			<MemberAvatar name={payer.name} size={32} />
			<span className="min-w-0 [overflow-wrap:anywhere]">
				{payer.id === identityMemberId ? t('you') : payer.name}
			</span>
		</>
	);
	return (
		<>
			{payerLocked ? (
				<>
					<DetailRow label={t('paidBy')}>{face}</DetailRow>
					<FieldDescription className="-mt-2 pb-2">{t('payerLocked')}</FieldDescription>
				</>
			) : (
				<SelectRow
					id="paid-by"
					label={t('paidBy')}
					display={face}
					value={paidByMemberId}
					onChange={setPaidByMemberId}
					disabled={disabled}
				>
					{payerOptions.map((member) => (
						<option key={member.id} value={member.id}>
							{member.id === identityMemberId ? t('payerYou', { name: member.name }) : member.name}
						</option>
					))}
				</SelectRow>
			)}
			<DayRow
				id="expense-date"
				label={t('date')}
				value={occurredOn}
				empty={t('dateMissing')}
				max={todayInputValue()}
				onChange={setOccurredOn}
				disabled={disabled}
				required
				errorId={dateError ? 'expense-date-error' : undefined}
			/>
			{dateError && (
				<FieldError id="expense-date-error" className="py-2">
					{dateError}
				</FieldError>
			)}
		</>
	);
}
