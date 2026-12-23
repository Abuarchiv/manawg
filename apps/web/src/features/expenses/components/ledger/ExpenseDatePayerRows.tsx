'use client';

import { CalendarDays, UsersRound } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { FieldDescription, FieldError } from '@/components/ui/field';
import { DetailRow } from '@/components/wg/DetailRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { Member } from '@/components/wg/WgContextProvider';
import { todayInputValue } from '@/core/utils/local-date';
import { parseValidDate } from '@/core/utils/time';
import { useMessage } from '@/shared/i18n/message';
import { ROW_FOCUS, SelectRow } from '../recurring/SelectRow';
import { dayLabel } from './ledger-days';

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
	const locale = useLocale();
	const t = useTranslations('expenses-form.fields');
	const message = useMessage();
	const day = parseValidDate(`${occurredOn}T12:00`);
	const payer = payerOptions.find((member) => member.id === paidByMemberId);
	return (
		<>
			<SelectRow
				id="paid-by"
				icon={UsersRound}
				label={t('paidBy')}
				display={
					payer && (
						<>
							<MemberAvatar name={payer.name} size={30} />
							<span className="min-w-0 [overflow-wrap:anywhere]">
								{payer.id === identityMemberId ? t('you') : payer.name}
							</span>
						</>
					)
				}
				value={paidByMemberId}
				onChange={setPaidByMemberId}
				disabled={disabled || payerLocked}
			>
				{payerOptions.map((member) => (
					<option key={member.id} value={member.id}>
						{member.id === identityMemberId ? t('payerYou', { name: member.name }) : member.name}
					</option>
				))}
			</SelectRow>
			{payerLocked && <FieldDescription className="py-2">{t('payerLocked')}</FieldDescription>}
			<DetailRow
				icon={CalendarDays}
				label={<label htmlFor="expense-date">{t('date')}</label>}
				className={ROW_FOCUS}
			>
				<span aria-hidden className={dateError && 'text-destructive-text'}>
					{day ? message(dayLabel(day, new Date(), locale)) : t('dateMissing')}
				</span>
				<input
					id="expense-date"
					type="date"
					value={occurredOn}
					max={todayInputValue()}
					onChange={(event) => setOccurredOn(event.target.value)}
					// Desktop browsers open the calendar only from the small icon, which is invisible here.
					onClick={(event) => {
						try {
							event.currentTarget.showPicker();
						} catch {
							// Not supported or not allowed: the field can still be typed in.
						}
					}}
					disabled={disabled}
					required
					aria-invalid={Boolean(dateError)}
					aria-describedby={dateError ? 'expense-date-error' : undefined}
					className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
				/>
			</DetailRow>
			{dateError && (
				<FieldError id="expense-date-error" className="py-2">
					{dateError}
				</FieldError>
			)}
		</>
	);
}
