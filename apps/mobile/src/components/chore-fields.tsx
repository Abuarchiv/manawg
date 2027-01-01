import { type ReactNode, useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';
import { dayKeyOf, instantOfDay } from '@/core/utils/flat-day';
import { getAbsentMemberIds } from '@/features/chores/absence';
import {
	CadencePicker,
	ChoreTitle,
	cadenceLabel,
	isPreset,
	StarterPicker,
} from '~/components/chore-form';
import { Fold } from '~/components/section-head';
import { useSnackbar } from '~/components/snackbar';
import { ErrorText, Labelled } from '~/components/ui';
import { TEXT_BLOCKED_CODE } from '~/lib/api-errors';
import type { Cadence } from '~/lib/chore-text';
import { dayLabel } from '~/lib/day-label';
import { errorFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useAbsences } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIsOpen } from '~/lib/use-is-open';
import { useToday } from '~/lib/use-today';

export type ChoreValues = {
	title: string;
	/** Whose turn it is; null leaves it open. */
	memberId: string | null;
	cadence: Cadence;
	/** Calendar day of the flat, as `YYYY-MM-DD`. */
	dueDay: string;
};

type Part = keyof ChoreValues | 'form';

/** Which part of the form an answer of the server is about. */
const PART_OF_CODE: Record<string, Part> = {
	title_invalid: 'title',
	[TEXT_BLOCKED_CODE]: 'title',
	member_not_in_wg: 'memberId',
	member_id_invalid: 'memberId',
	interval_invalid: 'cadence',
	due_date_invalid: 'dueDay',
};

/** The one complaint of a chore form, at the part it is about; a changed answer takes it back. */
export function useChoreProblem() {
	const [problem, setProblem] = useState<{ part: Part; text: string } | null>(null);
	const titleField = useRef<TextInputInstance>(null);
	const show = useSnackbar();
	const isOpen = useIsOpen();

	function fail(part: Part, text: string) {
		errorFeedback();
		if (!isOpen()) return show({ text });
		setProblem({ part, text });
		// Focus also scrolls the field into view.
		if (part === 'title') titleField.current?.focus();
	}

	return {
		titleField,
		fail,
		failWith: (code: string, text: string) => fail(PART_OF_CODE[code] ?? 'form', text),
		clear: () => setProblem(null),
		clearFor: (values: Partial<ChoreValues>) =>
			setProblem((current) => (current && current.part in values ? null : current)),
		textOf: (part: Part) => (problem?.part === part ? problem.text : null),
	};
}

/** What, who, how often and when: the same fields for a new chore and for one of the plan. */
export function ChoreFields({
	values,
	onChange,
	problem: { titleField, textOf },
	autoFocus,
	dueLabel,
	dayPicker,
}: {
	values: ChoreValues;
	onChange: (values: Partial<ChoreValues>) => void;
	problem: ReturnType<typeof useChoreProblem>;
	autoFocus: boolean;
	dueLabel: string;
	dayPicker: ReactNode;
}) {
	const t = useT();
	const flat = useFlat();
	const { people, find } = usePeople();
	const today = dayKeyOf(new Date(useToday()), flat.timeZone);
	const absences = useAbsences().data?.absences ?? [];
	const [custom, setCustom] = useState(false);
	const { title, memberId, cadence, dueDay } = values;
	return (
		<>
			<View style={{ gap: 8 }}>
				<ChoreTitle
					ref={titleField}
					value={title}
					onChange={(text) => onChange({ title: text })}
					name={find(memberId)?.name ?? null}
					label={t('chores.form.task')}
					placeholder={t('chores.form.taskPlaceholder')}
					autoFocus={autoFocus}
				/>
				<ErrorText>{textOf('title')}</ErrorText>
			</View>
			<Labelled label={t('chores.form.assigned')}>
				<StarterPicker
					people={people.filter((person) => person.active)}
					you={flat.memberId}
					value={memberId}
					onChange={(id) => onChange({ memberId: id })}
					away={getAbsentMemberIds(
						absences,
						flat.timeZone,
						instantOfDay(dueDay, flat.timeZone)?.getTime(),
					)}
				/>
				<ErrorText>{textOf('memberId')}</ErrorText>
			</Labelled>
			{/* These have an answer already: the row says it, a tap changes it. */}
			<View>
				<Fold field title={t('chores.form.rhythm')} aside={cadenceLabel(cadence, t)}>
					<CadencePicker
						value={cadence}
						custom={custom || !isPreset(cadence)}
						onChange={(next, isCustom) => {
							setCustom(isCustom);
							onChange({ cadence: next });
						}}
					/>
				</Fold>
				<ErrorText>{textOf('cadence')}</ErrorText>
				<Fold field title={dueLabel} aside={dayLabel(dueDay, t, today)}>
					{dayPicker}
				</Fold>
				<ErrorText>{textOf('dueDay')}</ErrorText>
			</View>
		</>
	);
}
