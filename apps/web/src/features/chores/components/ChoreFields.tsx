'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, type RefObject, useState } from 'react';
import { NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { DayRow } from '@/components/wg/DayRow';
import { FormDisclosure } from '@/components/wg/FormDisclosure';
import { LEAD_CARD, LeadPhoto, PersonPanel } from '@/components/wg/lead-card';
import { SelectRow } from '@/components/wg/SelectRow';
import { useWg } from '@/components/wg/WgContextProvider';
import { dayKeyOf } from '@/core/utils/flat-day';
import type { ChoreEditForm } from '@/features/chores/chore-edit';
import { CHORE_NOTES_MAX, CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import { hyphenated, titleFit } from '@/features/chores/components/ChoreFace';
import {
	CADENCE_PRESETS,
	capitalised,
	formatChoreCadence,
} from '@/features/chores/components/chore-cadence';
import type { ChoreMember, RecurrenceType } from '@/features/chores/components/chore-types';
import { MemberPicker } from '@/features/chores/components/MemberPicker';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { choreThing } from '@/shared/things';

const EFFORTS = [
	{ value: 1, key: 'light' },
	{ value: 2, key: 'medium' },
	{ value: 3, key: 'heavy' },
] as const;

/** A title starts loud and steps down as it gets longer; `--fit` lets its longest word fit the line. */
const titleSize = (title: string) =>
	({
		'--size': `${title.length <= 18 ? 1.75 : title.length <= 40 ? 1.375 : 1.0625}rem`,
		'--fit': titleFit(title, 54),
	}) as CSSProperties;

interface ChoreFieldsProps {
	/** Makes the element ids unique when both forms are mounted. */
	idPrefix: string;
	titleId: string;
	titleInputRef?: RefObject<HTMLTextAreaElement | null>;
	values: ChoreEditForm;
	onChange: (patch: Partial<ChoreEditForm>) => void;
	members: ChoreMember[];
	/** Members who are away on the due day. */
	awayIds: string[];
	/** Names the choice of a person: whoever starts in a new chore, whose turn it is in an old one. */
	who: string;
	due: { label: string; empty: string; min?: string };
	pending: boolean;
}

/** Fields of the create and the edit form: what, who, when. The photo follows the words typed. */
export function ChoreFields({
	idPrefix,
	titleId,
	titleInputRef,
	values,
	onChange,
	members,
	awayIds,
	who,
	due,
	pending,
}: ChoreFieldsProps) {
	const { wg } = useWg();
	const locale = useLocale() as Locale;
	const t = useTranslations('chores.form');
	const tDetails = useTranslations('chores.details');
	const render = useMessage();
	// A note that is there already may be what somebody came to change.
	const [moreOpen, setMoreOpen] = useState(Boolean(values.notes));
	const thing = choreThing(values.title, locale);
	const assigned = members.find((member) => member.id === values.assigned);
	const cadence = `${values.recurrenceType}:${values.interval}`;
	const presets = CADENCE_PRESETS.some(([interval, type]) => `${type}:${interval}` === cadence)
		? CADENCE_PRESETS
		: [...CADENCE_PRESETS, [values.interval, values.recurrenceType] as const];
	const cadenceText = (interval: number, type: RecurrenceType) =>
		capitalised(render(formatChoreCadence(interval, type)));
	const effort = EFFORTS.find(({ value }) => value === values.effort) ?? EFFORTS[0];
	return (
		<>
			<PersonPanel name={assigned?.name ?? null}>
				<div className={cn(LEAD_CARD, 'justify-center')}>
					<LeadPhoto
						thing={thing}
						className="motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:duration-300"
					/>
					{/* The invisible words behind the field give it its height, so a long title is never cut. */}
					<label
						htmlFor={titleId}
						className={cn(
							'relative grid w-[58%] flex-1 cursor-text content-center text-[length:min(var(--size),var(--fit))] leading-[1.1] font-cut @max-[14rem]:w-full @max-[14rem]:text-[length:min(var(--size),calc(var(--fit)*1.15))] *:col-start-1 *:row-start-1 *:py-[0.1em]',
							hyphenated(values.title),
						)}
						style={titleSize(values.title || t('taskPlaceholder'))}
					>
						<span
							aria-hidden
							className="invisible overflow-hidden whitespace-pre-wrap [overflow-wrap:anywhere]"
						>
							{values.title || t('taskPlaceholder')}
						</span>
						<textarea
							id={titleId}
							ref={titleInputRef}
							aria-label={t('task')}
							rows={1}
							value={values.title}
							// One line of text that may wrap; blanks alone stay an empty title.
							onChange={(event) =>
								onChange({ title: event.target.value.replace(/\s*\n\s*/g, ' ').trimStart() })
							}
							onKeyDown={(event) => {
								if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
								event.preventDefault();
								event.currentTarget.blur();
							}}
							maxLength={CHORE_TITLE_MAX}
							placeholder={t('taskPlaceholder')}
							required
							disabled={pending}
							enterKeyHint="done"
							className="w-full min-w-0 resize-none bg-transparent text-[length:inherit]! outline-none [overflow-wrap:anywhere] placeholder:text-current/70"
						/>
					</label>
				</div>
			</PersonPanel>
			<MemberPicker
				name={`${idPrefix}-assigned`}
				label={who}
				members={members}
				value={values.assigned}
				nobody={t('nobody')}
				away={awayIds}
				disabled={pending}
				onChange={(assigned) => onChange({ assigned })}
			/>
			<div className="flex shrink-0 flex-col">
				<SelectRow
					id={`${idPrefix}-rhythm`}
					label={t('rhythm')}
					display={cadenceText(values.interval, values.recurrenceType)}
					value={cadence}
					disabled={pending}
					onChange={(value) => {
						const [type, interval] = value.split(':');
						onChange({ recurrenceType: type as RecurrenceType, interval: Number(interval) });
					}}
				>
					{presets.map(([interval, type]) => (
						<NativeSelectOption key={`${type}:${interval}`} value={`${type}:${interval}`}>
							{cadenceText(interval, type)}
						</NativeSelectOption>
					))}
				</SelectRow>
				<DayRow
					id={`${idPrefix}-due`}
					label={due.label}
					value={values.dueDay}
					empty={due.empty}
					min={due.min}
					today={dayKeyOf(new Date(), wg.timeZone)}
					disabled={pending}
					onChange={(dueDay) => onChange({ dueDay })}
				/>
				<FormDisclosure
					label={tDetails('more')}
					value={moreOpen ? '' : tDetails('moreHint')}
					open={moreOpen}
					onOpenChange={setMoreOpen}
					disabled={pending}
				>
					<SelectRow
						id={`${idPrefix}-schedule`}
						label={tDetails('schedule')}
						display={tDetails(values.scheduleMode)}
						value={values.scheduleMode}
						disabled={pending}
						onChange={(value) =>
							onChange({ scheduleMode: value === 'fixed' ? 'fixed' : 'floating' })
						}
					>
						<NativeSelectOption value="floating">{tDetails('floating')}</NativeSelectOption>
						<NativeSelectOption value="fixed">{tDetails('fixed')}</NativeSelectOption>
					</SelectRow>
					<SelectRow
						id={`${idPrefix}-effort`}
						label={tDetails('effort')}
						display={tDetails(`effortLevel.${effort.key}`)}
						value={effort.value}
						disabled={pending}
						onChange={(value) => onChange({ effort: Number(value) })}
					>
						{EFFORTS.map(({ value, key }) => (
							<NativeSelectOption key={key} value={value}>
								{tDetails(`effortLevel.${key}`)}
							</NativeSelectOption>
						))}
					</SelectRow>
					<Textarea
						id={`${idPrefix}-notes`}
						aria-label={tDetails('notes')}
						value={values.notes}
						onChange={(event) => {
							onChange({ notes: event.target.value });
							// It grows with the text and would run under the foot of the sheet.
							event.target.scrollIntoView({ block: 'nearest' });
						}}
						maxLength={CHORE_NOTES_MAX}
						rows={2}
						placeholder={tDetails('notesPlaceholder')}
						disabled={pending}
						className="mt-2 min-h-22 shrink-0 resize-none"
					/>
				</FormDisclosure>
			</div>
		</>
	);
}
