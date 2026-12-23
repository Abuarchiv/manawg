'use client';

import { CalendarDays, ChartNoAxesColumnIncreasing, Pin, Repeat2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CSSProperties, RefObject } from 'react';
import { NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { ThingPhoto } from '@/components/ui/thing';
import { DayRow } from '@/components/wg/DayRow';
import { SelectRow } from '@/components/wg/SelectRow';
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
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { choreThing, thingTone } from '@/shared/things';
import styles from './chores.module.css';

const EFFORTS = [
	{ value: 1, key: 'light' },
	{ value: 2, key: 'medium' },
	{ value: 3, key: 'heavy' },
] as const;

/** A title starts loud and steps down as it gets longer; `--fit` lets its longest word fit the line. */
const titleSize = (title: string) =>
	({
		'--size': `${title.length <= 18 ? 1.875 : title.length <= 40 ? 1.5 : title.length <= 75 ? 1.25 : 1.0625}rem`,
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
	due,
	pending,
}: ChoreFieldsProps) {
	const t = useTranslations('chores.form');
	const tDetails = useTranslations('chores.details');
	const render = useMessage();
	const thing = choreThing(values.title);
	const cadence = `${values.recurrenceType}:${values.interval}`;
	const presets = CADENCE_PRESETS.some(([interval, type]) => `${type}:${interval}` === cadence)
		? CADENCE_PRESETS
		: [...CADENCE_PRESETS, [values.interval, values.recurrenceType] as const];
	const cadenceText = (interval: number, type: RecurrenceType) =>
		capitalised(render(formatChoreCadence(interval, type)));
	const effort = EFFORTS.find(({ value }) => value === values.effort) ?? EFFORTS[0];
	return (
		<>
			<div
				className={cn(
					'@container relative flex min-h-[148px] shrink-0 items-center overflow-hidden rounded-3xl transition-colors duration-300 focus-within:ring-2 focus-within:ring-foreground/20',
					styles.loud,
				)}
				style={{ '--tone': thingTone(thing) } as CSSProperties}
			>
				{/* As on the poster of the plan: the thing on the right, cut by the edge. */}
				<span
					aria-hidden
					className="absolute inset-y-0 -right-2 flex w-[42%] items-center justify-center-safe @max-[14rem]:hidden"
				>
					<ThingPhoto
						key={thing}
						thing={thing}
						box={158}
						className="thing-shadow motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:slide-in-from-bottom-4 motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.3,1.5,0.5,1)]"
					/>
				</span>
				{/* The invisible words behind the field give it its height, so a long title is never cut. */}
				<label
					htmlFor={titleId}
					className={cn(
						'relative grid w-[62%] cursor-text content-center self-stretch py-3 pl-4 text-[length:min(var(--size),var(--fit))] leading-[1.1] font-extrabold tracking-[-0.03em] @max-[14rem]:w-full @max-[14rem]:pr-4 @max-[14rem]:text-[length:min(var(--size),calc(var(--fit)*1.15))] *:col-start-1 *:row-start-1 *:py-[0.1em]',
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
			<MemberPicker
				name={`${idPrefix}-assigned`}
				label={t('assigned')}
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
					icon={Repeat2}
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
					icon={CalendarDays}
					label={due.label}
					value={values.dueDay}
					empty={due.empty}
					min={due.min}
					disabled={pending}
					onChange={(dueDay) => onChange({ dueDay })}
				/>
				<SelectRow
					id={`${idPrefix}-schedule`}
					icon={Pin}
					label={tDetails('schedule')}
					display={tDetails(values.scheduleMode)}
					value={values.scheduleMode}
					disabled={pending}
					onChange={(value) => onChange({ scheduleMode: value === 'fixed' ? 'fixed' : 'floating' })}
				>
					<NativeSelectOption value="floating">{tDetails('floating')}</NativeSelectOption>
					<NativeSelectOption value="fixed">{tDetails('fixed')}</NativeSelectOption>
				</SelectRow>
				<SelectRow
					id={`${idPrefix}-effort`}
					icon={ChartNoAxesColumnIncreasing}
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
			</div>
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
				className="min-h-22 shrink-0 resize-none border-transparent bg-secondary"
			/>
		</>
	);
}
