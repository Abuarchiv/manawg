'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { type AbsenceInput, getAbsentMemberIds } from '@/features/chores/absence';
import { dueDayKey, formDueAt } from '@/features/chores/chore-due-date';
import {
	type ChoreEditChanges,
	type ChoreEditForm,
	type ChoreEditResult,
	choreEffort,
	choreScheduleMode,
	diffChoreEdit,
	rebaseChoreEdit,
} from '@/features/chores/chore-edit';
import { ChoreFields } from '@/features/chores/components/ChoreFields';
import type { Chore, ChoreMember } from '@/features/chores/components/chore-types';
import { SheetForm } from '@/features/chores/components/SheetForm';

interface EditFieldsProps {
	chore: Chore;
	members: ChoreMember[];
	absences: AbsenceInput[];
	pending: boolean;
	error: string | null;
	onSave: (base: Chore, changes: ChoreEditChanges) => Promise<ChoreEditResult>;
	onClose: () => void;
}

function EditFields({
	chore,
	members,
	absences,
	pending,
	error,
	onSave,
	onClose,
}: EditFieldsProps) {
	const { wg } = useWg();
	const t = useTranslations('chores.form');
	// The version the form opened on: edits are diffed against it and saved on top of it, so a
	// refresh that lands while the drawer is open cannot leak into the request. Only a version
	// conflict moves it, once the reloaded chore arrived.
	const [base, setBase] = useState(chore);
	const [awaitingRebase, setAwaitingRebase] = useState(false);
	const [values, setValues] = useState<ChoreEditForm>({
		title: base.title,
		assigned: base.assignedMemberId ?? '',
		dueDay: dueDayKey(base.nextDueAt, wg.timeZone),
		interval: base.intervalDays,
		recurrenceType: base.recurrenceType,
		scheduleMode: choreScheduleMode(base),
		notes: base.notes ?? '',
		effort: choreEffort(base),
	});
	const changes = diffChoreEdit(base, values, wg.timeZone);

	useEffect(() => {
		if (!awaitingRebase || chore.updatedAt === base.updatedAt) return;
		setValues(rebaseChoreEdit(base, chore, values, wg.timeZone));
		setBase(chore);
		setAwaitingRebase(false);
	}, [awaitingRebase, base, chore, values, wg.timeZone]);

	return (
		<SheetForm
			id="edit-chore-form"
			saveLabel={t('saveChanges')}
			missing={values.title.trim() ? null : 'title'}
			pending={pending}
			error={error}
			onSubmit={() => {
				if (Object.keys(changes).length === 0) return onClose();
				void onSave(base, changes).then((result) => {
					if (result === 'conflict') setAwaitingRebase(true);
				});
			}}
		>
			<ChoreFields
				idPrefix={`chore-edit-${chore.id}`}
				titleId={`chore-edit-title-${chore.id}`}
				values={values}
				onChange={(patch) => setValues((current) => ({ ...current, ...patch }))}
				members={members}
				awayIds={getAbsentMemberIds(
					absences,
					wg.timeZone,
					formDueAt(values, wg.timeZone).getTime(),
				)}
				who={t('assigned')}
				due={{ label: t('due'), empty: t('noDate') }}
				pending={pending}
			/>
		</SheetForm>
	);
}

/** Fix a typo, the rhythm, the due day or the assignee of an existing chore. */
export function ChoreEditDrawer({
	chore,
	onClose,
	...fields
}: Omit<EditFieldsProps, 'chore'> & {
	/** The chore to edit; without one the sheet is closed. */
	chore: Chore | undefined;
}) {
	const t = useTranslations('chores.form');
	// Keeps the form on screen while the sheet slides away.
	const [shown, setShown] = useState(chore);
	if (chore && chore !== shown) setShown(chore);
	return (
		<Drawer
			open={Boolean(chore)}
			onOpenChange={(next) => {
				if (!next && !fields.pending) onClose();
			}}
		>
			<DrawerContent>
				<SheetBar title={t('editTitle')} />
				{/* The popup unmounts when closed, so every opening starts from the stored chore. */}
				{shown && <EditFields key={shown.id} chore={shown} onClose={onClose} {...fields} />}
			</DrawerContent>
		</Drawer>
	);
}
