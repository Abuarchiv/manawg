import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { dueAtForDay } from '@/features/chores/chore-due-date';
import { choreCreateErrorMessage } from '@/features/chores/chore-errors';
import { CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import { ChoreFields, type ChoreValues, useChoreProblem } from '~/components/chore-fields';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText } from '~/components/ui';
import { WeekStrip } from '~/components/week-strip';
import { api, errorCode } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { CADENCE_MAX, type Cadence, cadenceFields, cadenceOf } from '~/lib/chore-text';
import { successFeedback, tapFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

/** The flat's calendar day `offset` days from today, as `YYYY-MM-DD`. */
function dayKeyAt(offset: number): string {
	const today = Date.parse(`${berlinDayKey(new Date())}T12:00:00Z`);
	return new Date(today + offset * MS_PER_DAY).toISOString().slice(0, 10);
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
	const params = useLocalSearchParams<{
		title?: string;
		intervalDays?: string;
		recurrenceType?: string;
	}>();
	const prefilled = typeof params.title === 'string' ? params.title.slice(0, CHORE_TITLE_MAX) : '';
	const suggested = suggestedCadence(params.intervalDays, params.recurrenceType);

	const [values, setValues] = useState<Omit<ChoreValues, 'dueDay'>>({
		title: prefilled,
		memberId: flat.memberId,
		cadence: suggested ?? { count: 1, unit: 'weeks' },
	});
	const [day, setDay] = useState(0);
	const [busy, setBusy] = useState(false);
	const problem = useChoreProblem();

	async function save() {
		show(null);
		if (!values.title.trim()) return problem.fail('title', t('native.choreTitleMissing'));
		const body = {
			title: values.title.trim(),
			...cadenceFields(values.cadence),
			assignedMemberId: values.memberId,
			nextDueAt: dueAtForDay(dayKeyAt(day)),
		};
		setBusy(true);
		problem.clear();
		try {
			await idempotent('create', sameBody(body), (idempotencyKey) =>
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
			router.back();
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
					values={{ ...values, dueDay: dayKeyAt(day) }}
					onChange={(changed) => {
						setValues((current) => ({ ...current, ...changed }));
						problem.clearFor(changed);
					}}
					problem={problem}
					autoFocus={!prefilled}
					dueLabel={t('chores.form.firstDue')}
					dayPicker={
						<WeekStrip
							chores={[]}
							counts={false}
							selected={day}
							onSelect={(offset) => {
								tapFeedback();
								setDay(offset);
								problem.clearFor({ dueDay: dayKeyAt(offset) });
							}}
						/>
					}
				/>
			</ScrollView>
		</Sheet>
	);
}
