'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode, RefObject } from 'react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import { berlinDayKey } from '@/core/utils/berlin-day';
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
	const t = useTranslations('chores.form');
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
						due={{
							label: t('firstDue'),
							empty: t('dueIn', { unit: values.recurrenceType, count: values.interval }),
							min: berlinDayKey(new Date()),
						}}
						pending={pending}
					/>
				</SheetForm>
			</DrawerContent>
		</Drawer>
	);
}
