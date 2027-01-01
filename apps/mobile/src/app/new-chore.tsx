import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { dayKeyOf } from '@/core/utils/flat-day';
import { weekStartOf } from '@/core/utils/week-start';
import { dueAtForDay } from '@/features/chores/chore-due-date';
import { choreCreateErrorMessage } from '@/features/chores/chore-errors';
import { CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import { planWeeks, weekdayIndex } from '@/features/chores/chore-week';
import type { Chore } from '@/features/chores/components/chore-types';
import { ChoreFields, type ChoreValues, useChoreProblem } from '~/components/chore-fields';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText } from '~/components/ui';
import { WeekStrip } from '~/components/week-strip';
import { api, errorCode } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { CADENCE_MAX, type Cadence, cadenceFields, cadenceOf } from '~/lib/chore-text';
import { useKeepEntries } from '~/lib/confirm';
import { successFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';
import { useIsOpen } from '~/lib/use-is-open';
import { useToday } from '~/lib/use-today';

const WEEKLY: Cadence = { count: 1, unit: 'weeks' };

/** Seven days from today on, for the first due date; with a later day the last week that has it. */
function firstDays(flat: { currency: string; timeZone: string }, now: number, preset: string) {
	const { timeZone } = flat;
	const weekStart = weekStartOf(flat);
	const first = weekdayIndex(dayKeyOf(new Date(now), timeZone), weekStart);
	const days = planWeeks<Chore>([], undefined, timeZone, now, weekStart).flat();
	const from = days.findIndex(({ key }) => key === preset) - 6;
	return days.slice(Math.max(first, from)).slice(0, 7);
}

/** The rhythm a suggestion of the empty plan brings along, if it is one the form can set. */
function suggestedCadence(intervalDays?: string, recurrenceType?: string): Cadence | null {
	const days = Number(intervalDays);
	if (!Number.isInteger(days) || days < 1) return null;
	if (recurrenceType !== 'days' && recurrenceType !== 'months') return null;
	const cadence = cadenceOf({ intervalDays: days, recurrenceType });
	return cadence.count <= CADENCE_MAX[cadence.unit] ? cadence : null;
}

export default function NewChore() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const isOpen = useIsOpen();
	const params = useLocalSearchParams<{
		title?: string;
		intervalDays?: string;
		recurrenceType?: string;
		dueDay?: string;
	}>();
	const prefilled = typeof params.title === 'string' ? params.title.slice(0, CHORE_TITLE_MAX) : '';
	const rhythm = suggestedCadence(params.intervalDays, params.recurrenceType) ?? WEEKLY;

	const [values, setValues] = useState<Omit<ChoreValues, 'dueDay'>>({
		title: prefilled,
		memberId: flat.memberId,
		cadence: rhythm,
	});
	const now = useToday();
	const today = dayKeyOf(new Date(now), flat.timeZone);
	const preset = params.dueDay && params.dueDay > today ? params.dueDay : today;
	const [picked, setPicked] = useState<string | null>(null);
	const dueDay = picked ?? preset;
	const [busy, setBusy] = useState(false);
	const problem = useChoreProblem();
	useKeepEntries(
		!busy &&
			(values.title.trim() !== prefilled.trim() ||
				values.memberId !== flat.memberId ||
				values.cadence.count !== rhythm.count ||
				values.cadence.unit !== rhythm.unit ||
				dueDay !== preset),
	);

	async function save() {
		show(null);
		if (!values.title.trim()) return problem.fail('title', t('native.choreTitleMissing'));
		const body = {
			title: values.title.trim(),
			...cadenceFields(values.cadence),
			assignedMemberId: values.memberId,
			nextDueAt: dueAtForDay(dueDay, flat.timeZone),
		};
		setBusy(true);
		problem.clear();
		try {
			// An untouched day moves on at midnight, and the repeat of a lost save must stay the same one.
			const fingerprint = JSON.stringify({ ...body, nextDueAt: picked });
			await idempotent('create', { fingerprint, body }, (idempotencyKey, body) =>
				api(flatPath(flat, 'chores'), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			successFeedback();
			void client.invalidateQueries({ queryKey: flatKey(flat, 'chores') });
			void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
			if (isOpen()) router.back();
			show({ text: t('native.choreAdded', { title: body.title }) });
		} catch (cause) {
			const code = errorCode(cause);
			setBusy(false);
			problem.failWith(code, t(writeError(code, choreCreateErrorMessage(code))));
		}
	}

	return (
		<Sheet
			title={t('chores.form.title')}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{problem.textOf('form')}</ErrorText>
					<Button
						size="large"
						label={t('chores.form.saveAria')}
						busy={busy}
						onPress={() => void save()}
					/>
				</View>
			}
		>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="on-drag"
				contentContainerStyle={SHEET_BODY}
			>
				<ChoreFields
					values={{ ...values, dueDay }}
					onChange={(changed) => {
						setValues((current) => ({ ...current, ...changed }));
						problem.clearFor(changed);
					}}
					problem={problem}
					autoFocus={!prefilled}
					dueLabel={t('chores.form.firstDue')}
					dayPicker={
						<WeekStrip
							plain
							days={firstDays(flat, now, preset)}
							selected={dueDay}
							onSelect={(day) => {
								setPicked(day);
								problem.clearFor({ dueDay: day });
							}}
						/>
					}
				/>
			</ScrollView>
		</Sheet>
	);
}
