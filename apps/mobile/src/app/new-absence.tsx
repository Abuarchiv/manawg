import { useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { dayKeyOf, endOfDay, instantOfDay, startOfDay } from '@/core/utils/flat-day';
import type { AbsenceInput } from '@/features/chores/absence';
import { ABSENCE_REASON_MAX } from '@/features/chores/chore-limits';
import type { Chore } from '@/features/chores/components/chore-types';
import { type Handover, planHandover } from '@/features/chores/handover';
import { choreThing } from '@/shared/things';
import { StarterPicker } from '~/components/chore-form';
import { useCloseSheet } from '~/components/expense-sheet';
import { MonthPicker } from '~/components/month-picker';
import { PersonThing } from '~/components/person-thing';
import { Fold } from '~/components/section-head';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, Field, Labelled, Row, RowWords, Spoken } from '~/components/ui';
import { useKeepEntries } from '~/lib/confirm';
import { dayLabel, laterDay, opening, shortDay } from '~/lib/day-label';
import { errorFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useAbsences, useChores, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useAbsenceActions } from '~/lib/use-absence-actions';
import { useIsOpen } from '~/lib/use-is-open';
import { useToday } from '~/lib/use-today';

type Offer = { absenceId: string; plan: Handover<Chore>[] };

/** Enters that somebody is away, then asks who takes the own chores that fall into it. */
export default function NewAbsence() {
	const [offer, setOffer] = useState<Offer | null>(null);
	return offer ? <HandoverStep offer={offer} /> : <AbsenceForm onOffer={setOffer} />;
}

function AbsenceForm({ onOffer }: { onOffer: (offer: Offer) => void }) {
	const t = useT();
	const flat = useFlat();
	const { day } = useLocalSearchParams<{ day?: string }>();
	const close = useCloseSheet('/chores');
	const isOpen = useIsOpen();
	const show = useSnackbar();
	const today = dayKeyOf(new Date(useToday()), flat.timeZone);
	const people = usePeople().people.filter((person) => person.active);
	// The API lets only the admin enter somebody else.
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const chores = useChores().data?.chores ?? [];
	const absences = useAbsences().data?.absences ?? [];
	const { add, busy } = useAbsenceActions();
	// Until one is picked the day is today, also when the form stays open over midnight.
	const [days, setDays] = useState<{ start: string; end: string } | null>(null);
	const { start, end } = days ?? { start: day ?? today, end: day ?? today };
	const [memberId, setMemberId] = useState(flat.memberId);
	const [reason, setReason] = useState('');
	const [error, setError] = useState<string | null>(null);
	// Closed while it saves, the sheet could not ask who takes the chores, and nothing else does.
	const leaving = useRef(false);
	usePreventRemove(busy && memberId === flat.memberId, ({ repeat }) => {
		if (leaving.current) repeat();
	});
	useKeepEntries(!busy && (days !== null || memberId !== flat.memberId || reason.trim() !== ''));

	function change<T>(set: (value: T) => void) {
		return (value: T) => {
			setError(null);
			set(value);
		};
	}

	async function save() {
		show(null);
		const from = instantOfDay(start, flat.timeZone);
		const to = instantOfDay(end, flat.timeZone);
		// The list knows no past absences: one would seem saved and not be there.
		if (!from || !to || end < today) {
			errorFeedback();
			return setError(t('chores.absence.endInPast'));
		}
		setError(null);
		const body = {
			memberId,
			startDate: startOfDay(from, flat.timeZone).toISOString(),
			endDate: endOfDay(to, flat.timeZone).toISOString(),
			reason: reason.trim() || null,
		};
		// Untouched days move on at midnight, and the repeat of a lost save must stay the same one.
		const fingerprint = JSON.stringify([memberId, days, body.reason]);
		const answer = await add({ fingerprint, body });
		if ('refusal' in answer) {
			const text = t(answer.refusal);
			return isOpen() ? setError(text) : show({ text });
		}
		const { absence } = answer.data;
		const plan = memberId === flat.memberId && isOpen() ? handoverOf(absence) : [];
		if (plan.length > 0) return onOffer({ absenceId: absence.id, plan });
		leaving.current = true;
		close();
		show({ text: t('chores.absence.saved') });
	}

	const handoverOf = (absence: Omit<AbsenceInput, 'memberName'>) =>
		planHandover({
			chores,
			memberId,
			period: absence,
			members: people,
			absences: [...absences, absence],
			zone: flat.timeZone,
		});

	return (
		<Sheet
			title={t('chores.absence.add')}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{error}</ErrorText>
					<Button
						size="large"
						label={t('chores.absence.save')}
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
				{isAdmin && people.length > 1 ? (
					<Labelled label={t('chores.absence.member')}>
						<StarterPicker
							people={people}
							you={flat.memberId}
							value={memberId}
							onChange={change((id) => setMemberId(id ?? flat.memberId))}
							nobody={false}
						/>
					</Labelled>
				) : null}
				<View>
					<Fold field title={t('chores.absence.from')} aside={opening(dayLabel(start, t, today))}>
						<MonthPicker
							value={start}
							// "Until" follows while it is earlier; a single day is the most common case.
							onChange={change((next: string) =>
								setDays({ start: next, end: laterDay(end, next) }),
							)}
						/>
					</Fold>
					<Fold field title={t('chores.absence.until')} aside={opening(dayLabel(end, t, today))}>
						<MonthPicker
							value={end}
							min={laterDay(start, today)}
							onChange={change((next: string) => setDays({ start, end: next }))}
						/>
					</Fold>
				</View>
				<Field
					label={t('chores.absence.reason')}
					value={reason}
					onChangeText={change(setReason)}
					maxLength={ABSENCE_REASON_MAX}
					returnKeyType="done"
				/>
			</ScrollView>
		</Sheet>
	);
}

/** Which chores fall into the own absence and who would take them; nothing moves without a tap. */
function HandoverStep({ offer: { absenceId, plan } }: { offer: Offer }) {
	const t = useT();
	const close = useCloseSheet('/chores');
	const isOpen = useIsOpen();
	const show = useSnackbar();
	const { find } = usePeople();
	const { timeZone } = useFlat();
	const { handOver, busy } = useAbsenceActions();
	const [error, setError] = useState<string | null>(null);

	async function giveAway() {
		setError(null);
		const answer = await handOver(
			absenceId,
			plan.map(({ chore, toMemberId }) => ({ choreId: chore.id, toMemberId })),
		);
		if ('refusal' in answer) {
			const text = t(answer.refusal);
			return isOpen() ? setError(text) : show({ text });
		}
		const { handedOver, skipped } = answer.data;
		close();
		show({
			text:
				skipped.length > 0
					? t('chores.handover.skipped', { count: skipped.length })
					: t('chores.handover.done', { count: handedOver.length }),
		});
	}

	return (
		<Sheet
			title={t('chores.handover.title')}
			close={t('shell.ui.close')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{error}</ErrorText>
					<Button
						size="large"
						label={t('chores.handover.confirm')}
						busy={busy}
						onPress={() => void giveAway()}
					/>
					<Button
						size="large"
						variant="secondary"
						label={t('chores.handover.keep')}
						disabled={busy}
						onPress={close}
					/>
				</View>
			}
		>
			<ScrollView contentContainerStyle={SHEET_BODY}>
				<Spoken color="mutedForeground">{t('chores.handover.body', { count: plan.length })}</Spoken>
				<View>
					{plan.map(({ chore, toMemberId }) => {
						const name = find(toMemberId)?.name ?? t('common.unknownPerson');
						return (
							<Row key={chore.id}>
								<PersonThing things={[choreThing(chore.title, locale)]} name={name} />
								<RowWords
									title={chore.title}
									detail={t('chores.handover.row', {
										name,
										day: shortDay(chore.nextDueAt, timeZone),
									})}
								/>
							</Row>
						);
					})}
				</View>
			</ScrollView>
		</Sheet>
	);
}
