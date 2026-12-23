import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, type TextInputInstance, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { dueAtForDay } from '@/features/chores/chore-due-date';
import { choreCreateErrorMessage } from '@/features/chores/chore-errors';
import { CHORE_TITLE_MAX } from '@/features/chores/chore-limits';
import { CadencePicker, ChoreSuggestions, StarterPicker } from '~/components/chore-form';
import { Labelled } from '~/components/expense-form';
import { Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, Disc, ErrorText, Field, Typography } from '~/components/ui';
import { WeekStrip } from '~/components/week-strip';
import { api, errorCode } from '~/lib/api';
import { type Cadence, cadenceFields, everyText } from '~/lib/chore-text';
import { errorFeedback, successFeedback, tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { choreGlyph } from '~/lib/item-glyph';
import { usePeople } from '~/lib/people';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useColors } from '~/lib/theme';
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

const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });

/** The flat's calendar day `offset` days from today, as `YYYY-MM-DD`. */
function dayKeyAt(offset: number): string {
	const today = Date.parse(`${berlinDayKey(new Date())}T12:00:00Z`);
	return new Date(today + offset * MS_PER_DAY).toISOString().slice(0, 10);
}

export default function NewChore() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();
	const colors = useColors();
	const { people, find, colorOf } = usePeople();
	const params = useLocalSearchParams<{ title?: string }>();
	const prefilled = typeof params.title === 'string' ? params.title.slice(0, CHORE_TITLE_MAX) : '';

	const [title, setTitle] = useState(prefilled);
	const [starterId, setStarterId] = useState<string | null>(flat.memberId);
	const [cadence, setCadence] = useState<Cadence>({ count: 1, unit: 'weeks' });
	const [custom, setCustom] = useState(false);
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
		<Sheet title={t('native.newChore')} close={t('expenses-form.actions.cancel')}>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="on-drag"
				contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 24 }}
			>
				<View style={{ gap: 12 }}>
					<Field
						ref={titleField}
						label={t('chores.form.task')}
						placeholder={t('chores.form.taskPlaceholder')}
						value={title}
						onChangeText={changeTitle}
						error={errorOf('title')}
						maxLength={CHORE_TITLE_MAX}
						autoFocus={!prefilled}
						returnKeyType="done"
						style={{ backgroundColor: colors.card }}
					/>
					<ChoreSuggestions
						value={title}
						onPick={(picked) => {
							changeTitle(picked);
							Keyboard.dismiss();
						}}
					/>
				</View>
				<Labelled label={t('native.choreWho')}>
					<StarterPicker
						people={people.filter((person) => person.active)}
						value={starterId}
						onChange={(id) => {
							setStarterId(id);
							clear('starter');
						}}
					/>
					<ErrorText>{errorOf('starter')}</ErrorText>
				</Labelled>
				<Labelled label={t('native.choreHowOften')}>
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
				<Labelled label={t('native.choreFirstTime')}>
					<WeekStrip
						chores={[]}
						selected={day}
						onSelect={(offset) => {
							tapFeedback();
							setDay(offset);
							clear('day');
						}}
					/>
					<ErrorText>{errorOf('day')}</ErrorText>
				</Labelled>
			</ScrollView>
			<SafeAreaView
				edges={['bottom']}
				style={{
					paddingHorizontal: 16,
					paddingTop: 12,
					paddingBottom: 12,
					gap: 12,
					borderTopWidth: StyleSheet.hairlineWidth,
					borderTopColor: colors.border,
				}}
			>
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
					<Disc glyph={choreGlyph(title)} color={colorOf(starterId)} />
					<Typography variant="meta" style={{ flex: 1 }}>
						{summary}
					</Typography>
				</View>
				<ErrorText>{errorOf('form')}</ErrorText>
				<Button label={t('chores.form.save')} busy={busy} onPress={() => void save()} />
			</SafeAreaView>
		</Sheet>
	);
}
