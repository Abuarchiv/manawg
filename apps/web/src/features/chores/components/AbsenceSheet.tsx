'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { DayRow } from '@/components/wg/DayRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { QuietCard } from '@/components/wg/QuietCard';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { dayKeyOf } from '@/core/utils/flat-day';
import { formatShortDateRange } from '@/core/utils/time';
import { type AbsenceInput, canRemoveAbsence } from '@/features/chores/absence';
import { ABSENCE_REASON_MAX } from '@/features/chores/chore-limits';
import type { ChoreMember } from '@/features/chores/components/chore-types';
import { HandoverStep } from '@/features/chores/components/HandoverStep';
import { MemberPicker } from '@/features/chores/components/MemberPicker';
import { SheetForm } from '@/features/chores/components/SheetForm';
import { type AbsenceFormState, useAbsenceFormState } from '@/features/chores/hooks/use-absences';
import type { ChoresPageState } from '@/features/chores/hooks/use-chores-page';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

type Absences = ChoresPageState['absences'];

interface AbsenceSheetProps {
	absences: Absences;
	/** The list may be missing: an empty one then says nothing about who is away. */
	loadError: string | null;
	/** Whom the viewer may enter: the API allows only oneself, or everybody as admin. */
	members: ChoreMember[];
	currentMemberId: string;
	isAdmin: boolean;
}

const WHO = 'flex min-w-[min(12rem,100%)] flex-1 flex-wrap items-center gap-3';

function AbsenceRow({
	absence,
	removable,
	armed,
	onArm,
	onChange,
	absences,
}: {
	absence: AbsenceInput;
	removable: boolean;
	/** Its button asks once more. */
	armed: boolean;
	onArm: (armed: boolean) => void;
	onChange: () => void;
	absences: Absences;
}) {
	const { wg } = useWg();
	const t = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const removing = absences.removing(absence.id);
	const range = formatShortDateRange(absence.startDate, absence.endDate, wg.timeZone, locale);
	const who = (
		<>
			<MemberAvatar name={absence.memberName} size={40} />
			<span className="flex min-w-[min(8rem,100%)] flex-1 flex-col">
				<span className="text-body font-semibold [overflow-wrap:anywhere]">
					{absence.memberName}
				</span>
				<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
					{absence.reason ? t('rangeReason', { range, reason: absence.reason }) : range}
				</span>
			</span>
		</>
	);
	return (
		<li
			id={`absence-${absence.id}`}
			className={cn(
				'-mx-2 flex min-h-13 flex-wrap items-center justify-end gap-x-3 gap-y-1 rounded-2xl px-2 py-1.5 transition-colors duration-700',
				absence.id === absences.flashId && 'bg-brand-soft',
			)}
		>
			{/* With large text the words stand below the face instead of breaking a date. */}
			{removable && !isQueuedCreateId(absence.id) ? (
				<button
					type="button"
					className={cn(
						WHO,
						'rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring',
					)}
					disabled={removing}
					onClick={onChange}
					aria-label={t('changeAria', { name: absence.memberName, range })}
				>
					{who}
				</button>
			) : (
				<span className={WHO}>{who}</span>
			)}
			{removable && (
				<span className="flex flex-wrap justify-end gap-2">
					{armed && (
						<Button
							variant="ghost"
							size="sm"
							disabled={removing}
							onClick={() => onArm(false)}
							aria-label={t('cancelRemoveAria', { name: absence.memberName })}
						>
							{t('cancel')}
						</Button>
					)}
					<Button
						variant={armed ? 'destructive' : 'secondary'}
						size="sm"
						disabled={removing}
						onClick={() => {
							onArm(!armed);
							if (armed) void absences.remove(absence.id);
						}}
						aria-label={t(armed ? 'removeConfirmAria' : 'removeAria', {
							name: absence.memberName,
							range,
						})}
					>
						{removing && <Spinner data-icon="inline-start" aria-hidden />}
						{t(armed ? 'removeConfirm' : 'remove')}
					</Button>
				</span>
			)}
		</li>
	);
}

function AbsenceForm({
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
function AbsenceEdit({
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

function AbsenceBody({
	absences,
	loadError,
	members,
	currentMemberId,
	isAdmin,
}: AbsenceSheetProps) {
	const t = useTranslations('chores.absence');
	const { absenceStart, absenceEnd, absenceReason } = absences.form;
	const missing = absences.items.length === 0 ? loadError : null;
	const error = absences.listError ?? missing;
	const started = Boolean(absenceReason || absenceStart || absenceEnd);
	const [formOpen, setFormOpen] = useState(absences.startWithForm || started);
	// One row at a time: two buttons that remove something never stand below each other.
	const [armedId, setArmedId] = useState<string | null>(null);
	const [editing, setEditing] = useState<AbsenceInput | null>(null);
	const listRef = useRef<HTMLDivElement>(null);
	// Saving clears the fields: back to the list, which now shows the new entry.
	const [wasAdding, setWasAdding] = useState(absences.adding);
	if (wasAdding !== absences.adding) {
		setWasAdding(absences.adding);
		if (!absences.adding && !started && !absences.error) setFormOpen(false);
	}

	function toggle(open: boolean) {
		if (!open) absences.cancel();
		setFormOpen(open);
	}

	if (editing) {
		return (
			<AbsenceEdit
				absence={editing}
				absences={absences}
				onLeave={() => {
					setEditing(null);
					// The form goes away with its focus.
					requestAnimationFrame(() => listRef.current?.focus({ preventScroll: true }));
				}}
			/>
		);
	}
	if (!formOpen && absences.handover.offer) {
		return <HandoverStep handover={absences.handover} />;
	}

	if (formOpen) {
		return (
			<>
				<SheetBar
					title={t('add')}
					back={{
						label: t('cancel'),
						onClick: () => toggle(false),
						disabled: absences.adding,
					}}
				/>
				<AbsenceForm
					form={absences.form}
					members={members}
					pending={absences.adding}
					error={absences.error}
					onChange={absences.change}
					onSave={() => void absences.add()}
				/>
			</>
		);
	}
	return (
		<>
			<SheetBar title={t('title')} />
			<div
				ref={listRef}
				tabIndex={-1}
				className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain px-5 pb-4 outline-none"
			>
				{error && (
					<Alert variant="destructive">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}
				{absences.items.length > 0 && (
					<ul className="flex flex-col">
						{absences.items.map((absence) => (
							<AbsenceRow
								key={absence.id}
								absence={absence}
								removable={canRemoveAbsence(absence, currentMemberId, isAdmin)}
								armed={armedId === absence.id}
								onArm={(armed) => {
									setArmedId(armed ? absence.id : null);
									// The pressed button goes away; the focus must not fall out of the sheet.
									if (!armed) listRef.current?.focus({ preventScroll: true });
								}}
								onChange={() => setEditing(absence)}
								absences={absences}
							/>
						))}
					</ul>
				)}
				{absences.loaded && absences.items.length === 0 && (
					<QuietCard as="p" thing="suitcase" title={t('emptyTitle')} />
				)}
				<p className="text-meta text-pretty text-muted-foreground">{t('explain')}</p>
			</div>
			<DrawerFooter className="px-[min(1.25rem,5vw)] pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
				<Button
					size="lg"
					className="px-[min(1.5rem,5vw)]"
					aria-expanded={false}
					aria-controls="absence-form"
					onClick={() => toggle(true)}
				>
					{t('add')}
				</Button>
			</DrawerFooter>
		</>
	);
}

/** Who is away and when; the form for a new entry opens in the same sheet. */
export function AbsenceSheet(props: AbsenceSheetProps) {
	const { open, setOpen, adding, saving, items, handover } = props.absences;
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next && (adding || handover.busy || items.some(({ id }) => saving(id)))) return;
				// Closing the sheet leaves the chores as they are.
				if (!next) handover.dismiss();
				setOpen(next);
			}}
		>
			<DrawerContent>
				<AbsenceBody {...props} />
			</DrawerContent>
		</Drawer>
	);
}
