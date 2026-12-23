'use client';

import { CalendarCheck, CalendarDays } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { DayRow } from '@/components/wg/DayRow';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useConfirmDelete } from '@/core/hooks/use-confirm-delete';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { formatShortDateRange } from '@/core/utils/time';
import { type AbsenceInput, canRemoveAbsence } from '@/features/chores/absence';
import { ABSENCE_REASON_MAX } from '@/features/chores/chore-limits';
import type { ChoreMember } from '@/features/chores/components/chore-types';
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
	absences,
}: {
	absence: AbsenceInput;
	removable: boolean;
	absences: Absences;
}) {
	const t = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const { confirmId, request, cancel } = useConfirmDelete();
	const armed = confirmId === absence.id;
	const removing = absences.removing(absence.id);
	const range = formatShortDateRange(absence.startDate, absence.endDate, locale);
	return (
		<li
			id={`absence-${absence.id}`}
			className={cn(
				'-mx-2 flex min-h-18 flex-wrap items-center justify-end gap-x-3 gap-y-1 rounded-2xl px-2 py-2 transition-colors duration-700',
				absence.id === absences.flashId && 'bg-lemon',
			)}
		>
			{/* With large text the words stand below the face instead of breaking a date. */}
			<span className="flex min-w-[min(12rem,100%)] flex-1 flex-wrap items-center gap-3">
				<MemberAvatar name={absence.memberName} size={48} />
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
							onClick={() => cancel()}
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
							if (request(absence.id)) void absences.remove(absence.id);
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
	const t = useTranslations('chores.absence');
	const tErrors = useTranslations('chores.errors');
	const { absenceStart, absenceEnd, setAbsenceStart, setAbsenceEnd, ...form } = absences.form;
	// An empty form starts with today, so the button works without touching a date.
	useEffect(() => {
		if (absenceStart || absenceEnd) return;
		const today = berlinDayKey(new Date());
		setAbsenceStart(today);
		setAbsenceEnd(today);
	}, [absenceStart, absenceEnd, setAbsenceStart, setAbsenceEnd]);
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
					icon={CalendarDays}
					label={t('from')}
					value={absenceStart}
					empty={t('pickDay')}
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
					icon={CalendarCheck}
					label={t('until')}
					value={absenceEnd}
					empty={t('pickDay')}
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
				className="shrink-0 border-transparent bg-secondary"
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
	const t = useTranslations('chores.absence');
	const { absenceStart, absenceEnd, absenceReason, setAbsenceStart, setAbsenceEnd } = absences.form;
	const missing = absences.items.length === 0 ? loadError : null;
	const error = absences.listError ?? missing;
	// The form fills in today by itself: only anything else is a draft to keep.
	const today = berlinDayKey(new Date());
	const started = Boolean(
		absenceReason || [absenceStart, absenceEnd].some((day) => day && day !== today),
	);
	const [formOpen, setFormOpen] = useState(absences.startWithForm || started);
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

	if (formOpen) {
		return (
			<>
				<SheetBar title={t('add')} />
				<AbsenceForm absences={absences} members={members} />
				<Button
					variant="ghost"
					className="-mt-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] min-h-11 self-center"
					aria-expanded
					aria-controls="absence-form"
					disabled={absences.adding}
					onClick={() => toggle(false)}
				>
					{t('cancel')}
				</Button>
			</>
		);
	}
	return (
		<>
			<SheetBar title={t('title')} />
			<div className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain px-5 pb-4">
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
								absences={absences}
							/>
						))}
					</ul>
				)}
				{absences.loaded && absences.items.length === 0 && (
					<div className="flex flex-col items-center gap-2 py-4 text-center">
						<ThingPhoto thing="suitcase" box={168} />
						<p className="text-xl font-bold text-balance">{t('emptyTitle')}</p>
					</div>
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

/** Who is away soon, below the plan; a tap opens the list. */
export function AwayRow({ absences }: { absences: Absences }) {
	const t = useTranslations('chores.absence');
	const locale = useLocale() as Locale;
	const [first, ...rest] = absences.items;
	if (!first) return null;
	const range = formatShortDateRange(first.startDate, first.endDate, locale);
	const others = [...new Set(rest.map((absence) => absence.memberName))].filter(
		(name) => name !== first.memberName,
	);
	return (
		<section aria-labelledby="chores-away" className="flex min-w-0 flex-col gap-1">
			<h2 id="chores-away">{t('away')}</h2>
			<button
				type="button"
				aria-haspopup="dialog"
				onClick={() => absences.setOpen(true)}
				className="flex min-h-19 w-full min-w-0 flex-wrap items-center gap-3.5 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
			>
				<MemberAvatar name={first.memberName} size={60} />
				<span className="flex min-w-[min(8rem,100%)] flex-1 flex-col gap-1">
					<span className="text-body font-semibold [overflow-wrap:anywhere]">
						{first.memberName}
						{rest.length > 0 && t('more', { count: rest.length })}
					</span>
					<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
						{first.reason ? t('rangeReason', { range, reason: first.reason }) : range}
					</span>
				</span>
				<span className="flex shrink-0 -space-x-2.5">
					{others.slice(0, 3).map((name) => (
						<MemberAvatar key={name} name={name} size={36} className="ring-2 ring-background" />
					))}
				</span>
			</button>
		</section>
	);
}

/** Who is away and when; the form for a new entry opens in the same sheet. */
export function AbsenceSheet(props: AbsenceSheetProps) {
	const { open, setOpen, adding } = props.absences;
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next && adding) return;
				setOpen(next);
			}}
		>
			<DrawerContent>
				<AbsenceBody {...props} />
			</DrawerContent>
		</Drawer>
	);
}
