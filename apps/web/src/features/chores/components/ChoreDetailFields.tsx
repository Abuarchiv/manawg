'use client';

import { useTranslations } from 'next-intl';
import type { ReactElement } from 'react';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CHORE_NOTES_MAX } from '@/features/chores/chore-limits';
import type { ScheduleMode } from '@/features/chores/components/chore-types';

const EFFORTS = [
	{ value: 1, key: 'light' },
	{ value: 2, key: 'medium' },
	{ value: 3, key: 'heavy' },
] as const;

interface ChoreDetailFieldsProps {
	/** Makes the element ids unique when the form and an edit drawer are both mounted. */
	idPrefix: string;
	scheduleMode: ScheduleMode;
	onScheduleModeChange: (mode: ScheduleMode) => void;
	effort: number;
	onEffortChange: (effort: number) => void;
	notes: string;
	onNotesChange: (notes: string) => void;
	pending: boolean;
}

/** Schedule mode, effort and the "what counts as done" note, shared by the create form and the edit drawer. */
export function ChoreDetailFields({
	idPrefix,
	scheduleMode,
	onScheduleModeChange,
	effort,
	onEffortChange,
	notes,
	onNotesChange,
	pending,
}: ChoreDetailFieldsProps): ReactElement {
	const t = useTranslations('chores.details');
	return (
		<>
			<Field data-disabled={pending}>
				<FieldLabel id={`${idPrefix}-schedule-label`}>{t('schedule')}</FieldLabel>
				<ToggleGroup
					variant="segmented"
					value={[scheduleMode]}
					onValueChange={(values) => {
						const mode = values[0];
						if (mode === 'floating' || mode === 'fixed') onScheduleModeChange(mode);
					}}
					aria-labelledby={`${idPrefix}-schedule-label`}
					className="w-full"
				>
					<ToggleGroupItem value="floating" disabled={pending} className="flex-1">
						{t('floating')}
					</ToggleGroupItem>
					<ToggleGroupItem value="fixed" disabled={pending} className="flex-1">
						{t('fixed')}
					</ToggleGroupItem>
				</ToggleGroup>
				<FieldDescription>{t(`scheduleHint.${scheduleMode}`)}</FieldDescription>
			</Field>
			<Field data-disabled={pending}>
				<FieldLabel id={`${idPrefix}-effort-label`}>{t('effort')}</FieldLabel>
				<ToggleGroup
					variant="segmented"
					value={[String(effort)]}
					onValueChange={(values) => {
						const next = EFFORTS.find((entry) => String(entry.value) === values[0]);
						if (next) onEffortChange(next.value);
					}}
					aria-labelledby={`${idPrefix}-effort-label`}
					className="w-full"
				>
					{EFFORTS.map((entry) => (
						<ToggleGroupItem
							key={entry.key}
							value={String(entry.value)}
							disabled={pending}
							className="flex-1"
						>
							{t(`effortLevel.${entry.key}`)}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</Field>
			<Field data-disabled={pending}>
				<FieldLabel htmlFor={`${idPrefix}-notes`}>{t('notes')}</FieldLabel>
				<Textarea
					id={`${idPrefix}-notes`}
					value={notes}
					onChange={(event) => onNotesChange(event.target.value)}
					maxLength={CHORE_NOTES_MAX}
					rows={2}
					placeholder={t('notesPlaceholder')}
					disabled={pending}
					className="min-h-0 text-base"
				/>
			</Field>
		</>
	);
}
