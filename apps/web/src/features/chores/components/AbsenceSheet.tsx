'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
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
import { dayKeyOf } from '@/core/utils/flat-day';
import { formatShortDateRange } from '@/core/utils/time';
import { type AbsenceInput, canRemoveAbsence } from '@/features/chores/absence';
import { ABSENCE_REASON_MAX } from '@/features/chores/chore-limits';
import type { ChoreMember } from '@/features/chores/components/chore-types';
import { HandoverStep } from '@/features/chores/components/HandoverStep';
import { MemberPicker } from '@/features/chores/components/MemberPicker';
import { SheetForm } from '@/features/chores/components/SheetForm';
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

function AbsenceRow({
	absence,
	removable,
	armed,
	onArm,
	absences,
}: {
	absence: AbsenceInput;
	removable: boolean;
	/** Its button asks once more. */
	armed: boolean;
	onArm: (armed: boolean) => void;
	absences: Absences;
}) {
	const { wg } = useWg();
	const t = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const removing = absences.removing(absence.id);
	const range = formatShortDateRange(absence.startDate, absence.endDate, wg.timeZone, locale);
	return (
		<li
			id={`absence-${absence.id}`}
			className={cn(
				'-mx-2 flex min-h-13 flex-wrap items-center justify-end gap-x-3 gap-y-1 rounded-2xl px-2 py-1.5 transition-colors duration-700',
				absence.id === absences.flashId && 'bg-brand-soft',
			)}
		>
			{/* With large text the words stand below the face instead of breaking a date. */}
			<span className="flex min-w-[min(12rem,100%)] flex-1 flex-wrap items-center gap-3">
				<MemberAvatar name={absence.memberName} size={40} />
				<span className="flex min-w-[min(8rem,100%)] flex-1 flex-col">
					<span className="text-body font-semibold [overflow-wrap:anywhere]">
						{absence.memberName}
					</span>
					<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
						{absence.reason ? t('rangeReason', { range, reason: absence.reason }) : range}
					</span>
				</span>
			</span>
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

function AbsenceForm({ absences, members }: Pick<AbsenceSheetProps, 'absences' | 'members'>) {
	const { wg } = useWg();
	const t = useTranslations('chores.absence');
	const tErrors = useTranslations('chores.errors');
	const { absenceStart, absenceEnd, setAbsenceStart, setAbsenceEnd, ...form } = absences.form;
	// An empty form starts with today, so the button works without touching a date.
	useEffect(() => {
		if (absenceStart || absenceEnd) return;
		const today = dayKeyOf(new Date(), wg.timeZone);
		setAbsenceStart(today);
		setAbsenceEnd(today);
	}, [absenceStart, absenceEnd, setAbsenceStart, setAbsenceEnd, wg.timeZone]);
	// Said, not corrected: a day typed on a keyboard passes through earlier ones.
	const endsBeforeStart = absenceEnd !== '' && absenceEnd < absenceStart;
	return (
		<SheetForm
			id="absence-form"
			saveLabel={t('save')}
			missing={absenceStart && absenceEnd ? null : 'days'}
			pending={absences.adding}
			error={absences.error}
			onSubmit={() => {
				if (endsBeforeStart) document.getElementById('absence-end')?.focus();
				else void absences.add();
			}}
		>
			{members.length > 1 && (
				<MemberPicker
					name="absence-member"
					label={t('member')}
					members={members}
					value={form.absenceMemberId}
					disabled={absences.adding}
					onChange={(id) => {
						absences.change();
						form.setAbsenceMemberId(id);
					}}
				/>
			)}
			<div className="flex shrink-0 flex-col">
				<DayRow
					id="absence-start"
					label={t('from')}
					value={absenceStart}
					empty={t('pickDay')}
					today={dayKeyOf(new Date(), wg.timeZone)}
					required
					disabled={absences.adding}
					onChange={(day) => {
						absences.change();
						setAbsenceStart(day);
						// A single day is the most common case: "until" follows while it is empty or earlier.
						if (day && (!absenceEnd || absenceEnd < day)) setAbsenceEnd(day);
					}}
				/>
				<DayRow
					id="absence-end"
					label={t('until')}
					value={absenceEnd}
					empty={t('pickDay')}
					today={dayKeyOf(new Date(), wg.timeZone)}
					required
					min={absenceStart || undefined}
					disabled={absences.adding}
					onChange={(day) => {
						absences.change();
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
					absences.change();
					form.setAbsenceReason(event.target.value);
				}}
				maxLength={ABSENCE_REASON_MAX}
				placeholder={t('reasonPlaceholder')}
				disabled={absences.adding}
				enterKeyHint="done"
				className="shrink-0"
			/>
		</SheetForm>
	);
}

function AbsenceBody({
	absences,
	loadError,
	members,
	currentMemberId,
	isAdmin,
}: AbsenceSheetProps) {
	const { wg } = useWg();
	const t = useTranslations('chores.absence');
	const { absenceStart, absenceEnd, absenceReason, setAbsenceStart, setAbsenceEnd } = absences.form;
	const missing = absences.items.length === 0 ? loadError : null;
	const error = absences.listError ?? missing;
	// The form fills in today by itself: only anything else is a draft to keep.
	const today = dayKeyOf(new Date(), wg.timeZone);
	const started = Boolean(
		absenceReason || [absenceStart, absenceEnd].some((day) => day && day !== today),
	);
	const [formOpen, setFormOpen] = useState(absences.startWithForm || started);
	// One row at a time: two buttons that remove something never stand below each other.
	const [armedId, setArmedId] = useState<string | null>(null);
	const listRef = useRef<HTMLDivElement>(null);
	// Saving clears the fields: back to the list, which now shows the new entry.
	const [wasAdding, setWasAdding] = useState(absences.adding);
	if (wasAdding !== absences.adding) {
		setWasAdding(absences.adding);
		if (!absences.adding && !started && !absences.error) setFormOpen(false);
	}

	function toggle(open: boolean) {
		if (!open) {
			absences.change();
			setAbsenceStart('');
			setAbsenceEnd('');
			absences.form.setAbsenceReason('');
		}
		setFormOpen(open);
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
				<AbsenceForm absences={absences} members={members} />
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
	const { open, setOpen, adding, handover } = props.absences;
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next && (adding || handover.busy)) return;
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
