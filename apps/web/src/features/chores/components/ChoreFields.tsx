'use client';

import { CalendarDays, ChartNoAxesColumnIncreasing, Pin, Repeat2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { ThingPhoto } from '@/components/ui/thing';
import { DetailRow } from '@/components/wg/DetailRow';
import type { ChoreEditForm } from '@/features/chores/chore-edit';
import { CHORE_NOTES_MAX, CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import { titleFit } from '@/features/chores/components/ChoreFace';
import {
	CADENCE_PRESETS,
	capitalised,
	formatChoreCadence,
} from '@/features/chores/components/chore-cadence';
import type { ChoreMember, RecurrenceType } from '@/features/chores/components/chore-types';
import { DayInput } from '@/features/chores/components/DayInput';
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

/** A title starts loud and steps down as it gets longer; its longest word always fits the line. */
const titleSize = (title: string) =>
	`min(${title.length <= 18 ? 1.875 : title.length <= 40 ? 1.5 : title.length <= 75 ? 1.25 : 1.0625}rem,${titleFit(title, 90)})`;

/** The native picker, dressed as the value of its row. */
function RowSelect({
	id,
	value,
	disabled,
	onChange,
	children,
}: {
	id: string;
	value: string;
	disabled: boolean;
	onChange: (value: string) => void;
	children: ReactNode;
}) {
	return (
		<NativeSelect
			id={id}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			disabled={disabled}
			className="[&_select]:min-h-11 [&_select]:rounded-md [&_select]:border-0 [&_select]:bg-transparent [&_select]:py-0 [&_select]:pr-6.5 [&_select]:pl-2 [&_select]:font-semibold [&_select]:[field-sizing:content] [&_svg]:right-0"
		>
			{children}
		</NativeSelect>
	);
}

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
	return (
		<>
			<div
				className={cn(
					'@container flex shrink-0 flex-col items-center gap-1 rounded-3xl px-4 pt-3 pb-3 transition-colors duration-300 focus-within:ring-2 focus-within:ring-foreground/20',
					styles.loud,
				)}
				style={{ '--tone': thingTone(thing) } as CSSProperties}
			>
				<span className="flex h-[124px] items-end">
					<ThingPhoto
						key={thing}
						thing={thing}
						box={134}
						className="thing-shadow motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:slide-in-from-bottom-4 motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.3,1.5,0.5,1)]"
					/>
				</span>
				{/* The invisible words behind the field give it its height, so a long title is never cut. */}
				<label
					htmlFor={titleId}
					className="grid min-h-14 w-full cursor-text content-center text-center text-(length:--size) leading-[1.1] font-extrabold tracking-[-0.03em] *:col-start-1 *:row-start-1 *:py-[0.1em]"
					style={{ '--size': titleSize(values.title || t('taskPlaceholder')) } as CSSProperties}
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
						onChange={(event) => onChange({ title: event.target.value.replace(/\s*\n\s*/g, ' ') })}
						onKeyDown={(event) => {
							if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
							event.preventDefault();
							event.currentTarget.blur();
						}}
						maxLength={CHORE_TITLE_MAX}
						placeholder={t('taskPlaceholder')}
						disabled={pending}
						enterKeyHint="done"
						className="w-full min-w-0 resize-none bg-transparent text-center text-[length:inherit]! outline-none [overflow-wrap:anywhere] placeholder:text-current/70"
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
				<DetailRow
					icon={Repeat2}
					label={<label htmlFor={`${idPrefix}-rhythm`}>{t('rhythm')}</label>}
				>
					<RowSelect
						id={`${idPrefix}-rhythm`}
						value={cadence}
						disabled={pending}
						onChange={(value) => {
							const [type, interval] = value.split(':');
							onChange({
								recurrenceType: type as RecurrenceType,
								interval: Number(interval),
							});
						}}
					>
						{presets.map(([interval, type]) => (
							<NativeSelectOption key={`${type}:${interval}`} value={`${type}:${interval}`}>
								{capitalised(render(formatChoreCadence(interval, type)))}
							</NativeSelectOption>
						))}
					</RowSelect>
				</DetailRow>
				<DetailRow
					icon={CalendarDays}
					label={<label htmlFor={`${idPrefix}-due`}>{due.label}</label>}
				>
					<DayInput
						id={`${idPrefix}-due`}
						value={values.dueDay}
						empty={due.empty}
						min={due.min}
						disabled={pending}
						onChange={(dueDay) => onChange({ dueDay })}
					/>
				</DetailRow>
				<DetailRow
					icon={Pin}
					label={<label htmlFor={`${idPrefix}-schedule`}>{tDetails('schedule')}</label>}
				>
					<RowSelect
						id={`${idPrefix}-schedule`}
						value={values.scheduleMode}
						disabled={pending}
						onChange={(value) =>
							onChange({ scheduleMode: value === 'fixed' ? 'fixed' : 'floating' })
						}
					>
						<NativeSelectOption value="floating">{tDetails('floating')}</NativeSelectOption>
						<NativeSelectOption value="fixed">{tDetails('fixed')}</NativeSelectOption>
					</RowSelect>
				</DetailRow>
				<DetailRow
					icon={ChartNoAxesColumnIncreasing}
					label={<label htmlFor={`${idPrefix}-effort`}>{tDetails('effort')}</label>}
				>
					<RowSelect
						id={`${idPrefix}-effort`}
						value={String(values.effort)}
						disabled={pending}
						onChange={(value) => onChange({ effort: Number(value) })}
					>
						{EFFORTS.map(({ value, key }) => (
							<NativeSelectOption key={key} value={value}>
								{tDetails(`effortLevel.${key}`)}
							</NativeSelectOption>
						))}
					</RowSelect>
				</DetailRow>
			</div>
			<Textarea
				id={`${idPrefix}-notes`}
				aria-label={tDetails('notes')}
				value={values.notes}
				onChange={(event) => onChange({ notes: event.target.value })}
				maxLength={CHORE_NOTES_MAX}
				rows={2}
				placeholder={tDetails('notesPlaceholder')}
				disabled={pending}
				className="min-h-22 shrink-0 border-transparent bg-secondary"
			/>
		</>
	);
}
