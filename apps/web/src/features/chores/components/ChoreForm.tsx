'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode, RefObject } from 'react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { useDayText } from '@/core/hooks/use-day-text';
import { dayKeyOf } from '@/core/utils/flat-day';
import { formDueAt } from '@/features/chores/chore-due-date';
import type { ChoreEditForm } from '@/features/chores/chore-edit';
import { ChoreFields } from '@/features/chores/components/ChoreFields';
import type { ChoreMember } from '@/features/chores/components/chore-types';
import { SheetForm } from '@/features/chores/components/SheetForm';

/** Sheet for a new chore. */
export function ChoreForm({
	open,
	onClose,
	error,
	values,
	onChange,
	titleInputRef,
	members,
	awayIds,
	pending,
	onSubmit,
	children,
}: {
	open: boolean;
	onClose: () => void;
	error: string | null;
	values: ChoreEditForm;
	onChange: (patch: Partial<ChoreEditForm>) => void;
	titleInputRef: RefObject<HTMLTextAreaElement | null>;
	members: ChoreMember[];
	awayIds: string[];
	pending: boolean;
	onSubmit: () => void;
	children?: ReactNode;
}) {
	const { wg } = useWg();
	const t = useTranslations('chores.form');
	const today = dayKeyOf(new Date(), wg.timeZone);
	const dayText = useDayText(today);
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next && !pending) onClose();
			}}
		>
			<DrawerContent>
				<SheetBar title={t('title')} />
				<SheetForm
					id="add-chore-form"
					saveLabel={t('saveAria')}
					missing={values.title.trim() ? null : 'title'}
					pending={pending}
					error={error}
					onSubmit={onSubmit}
				>
					{children}
					<ChoreFields
						idPrefix="chore-new"
						titleId="chore-title"
						titleInputRef={titleInputRef}
						values={values}
						onChange={onChange}
						members={members}
						awayIds={awayIds}
						who={t('firstAssigned')}
						due={{
							label: t('firstDue'),
							empty: dayText(
								new Date(`${dayKeyOf(formDueAt(values, wg.timeZone), wg.timeZone)}T12:00`),
								'short',
							),
							min: today,
						}}
						pending={pending}
					/>
				</SheetForm>
			</DrawerContent>
		</Drawer>
	);
}
