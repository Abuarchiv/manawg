'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { DayRow } from '@/components/wg/DayRow';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { dayKeyOf } from '@/core/utils/flat-day';
import type { AbsenceInput } from '@/features/chores/absence';
import { ABSENCE_REASON_MAX } from '@/features/chores/chore-limits';
import type { ChoreMember } from '@/features/chores/components/chore-types';
import { MemberPicker } from '@/features/chores/components/MemberPicker';
import { SheetForm } from '@/features/chores/components/SheetForm';
import { type AbsenceFormState, useAbsenceFormState } from '@/features/chores/hooks/use-absences';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';

type Absences = ChoresPageState['absences'];

export function AbsenceForm({
	form: { days, setAbsenceStart, setAbsenceEnd, ...form },
	members,
	pending,
	error,
	onChange,
	onSave,
}: {
	form: AbsenceFormState;
	/** Whom it can be for; a single one is not asked for. */
	members: ChoreMember[];
	pending: boolean;
	error: string | null;
	onChange: () => void;
	onSave: () => void;
}) {
	const { wg } = useWg();
	const t = useTranslations('chores.absence');
	const tErrors = useTranslations('chores.errors');
	// Said, not corrected: a day typed on a keyboard passes through earlier ones.
	const endsBeforeStart = days.end !== '' && days.end < days.start;
	return (
		<SheetForm
			id="absence-form"
			saveLabel={t('save')}
			missing={days.start && days.end ? null : 'days'}
			pending={pending}
			error={error}
			onSubmit={() => {
				if (endsBeforeStart) document.getElementById('absence-end')?.focus();
				else onSave();
			}}
		>
			{members.length > 1 && (
				<MemberPicker
					name="absence-member"
					label={t('member')}
					members={members}
					value={form.absenceMemberId}
					disabled={pending}
					onChange={(id) => {
						onChange();
						form.setAbsenceMemberId(id);
					}}
				/>
			)}
			<div className="flex shrink-0 flex-col">
				<DayRow
					id="absence-start"
					label={t('from')}
					value={days.start}
					empty={t('pickDay')}
					today={dayKeyOf(new Date(), wg.timeZone)}
					required
					disabled={pending}
					onChange={(day) => {
						onChange();
						setAbsenceStart(day);
						// A single day is the most common case: "until" follows while it is empty or earlier.
						setAbsenceEnd(day && days.end < day ? day : days.end);
					}}
				/>
				<DayRow
					id="absence-end"
					label={t('until')}
					value={days.end}
					empty={t('pickDay')}
					today={dayKeyOf(new Date(), wg.timeZone)}
					required
					min={days.start || undefined}
					disabled={pending}
					onChange={(day) => {
						onChange();
						setAbsenceStart(days.start);
						setAbsenceEnd(day);
					}}
					errorId={endsBeforeStart ? 'absence-end-error' : undefined}
				/>
				{endsBeforeStart && (
					<FieldError id="absence-end-error" className="py-2">
						{tErrors('dateRangeInvalid')}
					</FieldError>
				)}
			</div>
			<Input
				id="absence-reason"
				aria-label={t('reason')}
				value={form.absenceReason}
				onChange={(event) => {
					onChange();
					form.setAbsenceReason(event.target.value);
				}}
				maxLength={ABSENCE_REASON_MAX}
				placeholder={t('reasonPlaceholder')}
				disabled={pending}
				enterKeyHint="done"
				className="shrink-0"
			/>
		</SheetForm>
	);
}

/** Days and reason of a saved absence; whose it is stays. */
export function AbsenceEdit({
	absence,
	absences,
	onLeave,
}: {
	absence: AbsenceInput;
	absences: Absences;
	onLeave: () => void;
}) {
	const t = useTranslations('chores.absence');
	const form = useAbsenceFormState(absence.memberId, useWg().wg.timeZone, absence);
	const [error, setError] = useState<string | null>(null);
	const pending = absences.saving(absence.id);
	return (
		<>
			<SheetBar
				title={t('change')}
				back={{ label: t('cancel'), onClick: onLeave, disabled: pending }}
			/>
			<AbsenceForm
				form={form}
				members={[]}
				pending={pending}
				error={error}
				onChange={() => setError(null)}
				onSave={async () => {
					const failure = await absences.save(absence, form);
					if (failure) setError(failure);
					else onLeave();
				}}
			/>
		</>
	);
}
