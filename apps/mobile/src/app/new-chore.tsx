import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, type TextInputInstance, View } from 'react-native';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { dueAtForDay } from '@/features/chores/chore-due-date';
import { choreCreateErrorMessage } from '@/features/chores/chore-errors';
import { CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { CadencePicker, ChoreTitle, isPreset, StarterPicker } from '~/components/chore-form';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, Labelled, Typography } from '~/components/ui';
import { WeekStrip } from '~/components/week-strip';
import { api, errorCode } from '~/lib/api';
import { CADENCE_MAX, type Cadence, cadenceFields, cadenceOf, everyText } from '~/lib/chore-text';
import { errorFeedback, successFeedback, tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { usePeople } from '~/lib/people';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

type Part = 'title' | 'starter' | 'cadence' | 'day' | 'form';

/** Which part of the form an answer of the server is about. */
const PART_OF_CODE: Record<string, Part> = {
	title_invalid: 'title',
	member_not_in_wg: 'starter',
	member_id_invalid: 'starter',
	interval_invalid: 'cadence',
	due_date_invalid: 'day',
};

/** Keeps the sentence at the bottom short; the field above shows the whole title. */
const SUMMARY_TITLE_MAX = 40;

const weekday = dateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });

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
	const { people, find } = usePeople();
	const params = useLocalSearchParams<{
		title?: string;
		intervalDays?: string;
		recurrenceType?: string;
	}>();
	const prefilled = typeof params.title === 'string' ? params.title.slice(0, CHORE_TITLE_MAX) : '';
	const suggested = suggestedCadence(params.intervalDays, params.recurrenceType);

	const [title, setTitle] = useState(prefilled);
	const [starterId, setStarterId] = useState<string | null>(flat.memberId);
	const [cadence, setCadence] = useState<Cadence>(suggested ?? { count: 1, unit: 'weeks' });
	const [custom, setCustom] = useState(suggested ? !isPreset(suggested) : false);
	const [day, setDay] = useState(0);
	const [error, setError] = useState<{ part: Part; text: string } | null>(null);
	const [busy, setBusy] = useState(false);
	const titleField = useRef<TextInputInstance>(null);
	const errorOf = (part: Part) => (error?.part === part ? error.text : null);

	/** A changed answer takes back the complaint about it. */
	const clear = (part: Part) => setError((current) => (current?.part === part ? null : current));

	function changeTitle(text: string) {
		setTitle(text);
		clear('title');
	}

	function fail(part: Part, text: string) {
		errorFeedback();
		setError({ part, text });
		// Focus also scrolls the field into view.
		if (part === 'title') titleField.current?.focus();
	}

	async function save() {
		show(null);
		if (!title.trim()) return fail('title', t('native.choreTitleMissing'));
		const body = {
			title: title.trim(),
			...cadenceFields(cadence),
			assignedMemberId: starterId,
			nextDueAt: dueAtForDay(dayKeyAt(day)),
		};
		setBusy(true);
		setError(null);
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
			fail(PART_OF_CODE[code] ?? 'form', t(choreCreateErrorMessage(code)));
		}
	}

	const start = t('native.choreStart', {
		day: day === 0 ? 'today' : day === 1 ? 'tomorrow' : 'later',
		weekday: weekday.format(new Date(`${dayKeyAt(day)}T12:00:00Z`)),
	});
	const name = title.trim();
	const shortName =
		name.length > SUMMARY_TITLE_MAX ? `${name.slice(0, SUMMARY_TITLE_MAX).trimEnd()}…` : name;
	const summary = [
		t('native.choreSummary', {
			title: name ? t('native.choreQuoted', { title: shortName }) : t('native.choreUntitled'),
			start,
			cadence: everyText(cadence, t),
		}),
		t('native.choreStarter', {
			who: starterId === null ? 'nobody' : starterId === flat.memberId ? 'self' : 'other',
			name: find(starterId)?.name ?? '',
		}),
	].join('\n');

	return (
		<Sheet
			title={t('chores.form.title')}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{errorOf('form')}</ErrorText>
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
				<View style={{ gap: 8 }}>
					<ChoreTitle
						ref={titleField}
						value={title}
						onChange={changeTitle}
						name={find(starterId)?.name ?? null}
						label={t('chores.form.task')}
						placeholder={t('chores.form.taskPlaceholder')}
						autoFocus={!prefilled}
					/>
					<ErrorText>{errorOf('title')}</ErrorText>
				</View>
				<Labelled label={t('chores.form.assigned')}>
					<StarterPicker
						people={people.filter((person) => person.active)}
						you={flat.memberId}
						value={starterId}
						onChange={(id) => {
							setStarterId(id);
							clear('starter');
						}}
					/>
					<ErrorText>{errorOf('starter')}</ErrorText>
				</Labelled>
				<Labelled label={t('chores.form.rhythm')}>
					<CadencePicker
						value={cadence}
						custom={custom}
						onChange={(next, isCustom) => {
							setCadence(next);
							setCustom(isCustom);
							clear('cadence');
						}}
					/>
					<ErrorText>{errorOf('cadence')}</ErrorText>
				</Labelled>
				<Labelled label={t('chores.form.firstDue')}>
					<WeekStrip
						chores={[]}
						counts={false}
						selected={day}
						onSelect={(offset) => {
							tapFeedback();
							setDay(offset);
							clear('day');
						}}
					/>
					<ErrorText>{errorOf('day')}</ErrorText>
				</Labelled>
				<Typography variant="meta" color="mutedForeground">
					{summary}
				</Typography>
			</ScrollView>
		</Sheet>
	);
}
