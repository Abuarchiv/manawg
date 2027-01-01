import { Redirect, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { dayKeyOf, endOfDay, instantOfDay, startOfDay, toDayKey } from '@/core/utils/flat-day';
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

/**
 * Enters that somebody is away, or with an id changes when, then asks who takes the own chores
 * that fall into it.
 */
export default function NewAbsence() {
	const { id } = useLocalSearchParams<{ id?: string }>();
	const absences = useAbsences().data?.absences;
	// As it was when the sheet opened: somebody else may remove it meanwhile.
	const [absence] = useState(() => absences?.find((each) => each.id === id));
	const [offer, setOffer] = useState<Offer | null>(null);
	if (offer) return <HandoverStep offer={offer} />;
	if (id && !absence) return <Redirect href="/absences" />;
	return <AbsenceForm absence={absence} onOffer={setOffer} />;
}

function AbsenceForm({
	absence: old,
	onOffer,
}: {
	absence: AbsenceInput | undefined;
	onOffer: (offer: Offer) => void;
}) {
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
	const { add, change: changeTo, busy } = useAbsenceActions();
	// Until one is picked the day is today, also when the form stays open over midnight.
	const [days, setDays] = useState<{ start: string; end: string } | null>(null);
	const first = old ? toDayKey(old.startDate, flat.timeZone) : (day ?? today);
	const { start, end } = days ?? {
		start: first,
		end: old ? toDayKey(old.endDate, flat.timeZone) : first,
	};
	const [memberId, setMemberId] = useState(old?.memberId ?? flat.memberId);
	const [reason, setReason] = useState(old?.reason ?? '');
	const [error, setError] = useState<string | null>(null);
	// Closed while it saves, the sheet could not ask who takes the chores, and nothing else does.
	const leaving = useRef(false);
	usePreventRemove(busy && memberId === flat.memberId, ({ repeat }) => {
		if (leaving.current) repeat();
	});
	useKeepEntries(
		!busy &&
			(days !== null ||
				memberId !== (old?.memberId ?? flat.memberId) ||
				reason.trim() !== (old?.reason ?? '')),
	);
	// Coming home early may end an absence in the past. Otherwise it would seem saved and not be
	// there, as the list knows no past ones.
	const mayBeOver = old !== undefined && start === first;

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
		if (!from || !to || (end < today && !mayBeOver)) {
			errorFeedback();
			return setError(t('chores.absence.endInPast'));
		}
		setError(null);
		const period = {
			startDate: startOfDay(from, flat.timeZone).toISOString(),
			endDate: endOfDay(to, flat.timeZone).toISOString(),
			reason: reason.trim() || null,
		};
		// Untouched days move on at midnight, and the repeat of a lost save must stay the same one.
		const fingerprint = JSON.stringify([memberId, days, period.reason]);
		const answer = old
			? await changeTo(old.id, period)
			: await add({ fingerprint, body: { memberId, ...period } });
		if ('refusal' in answer) {
			const text = t(answer.refusal);
			return isOpen() ? setError(text) : show({ text });
		}
		const { absence } = answer.data;
		const plan = memberId === flat.memberId && isOpen() ? handoverOf(absence) : [];
		if (plan.length > 0) return onOffer({ absenceId: absence.id, plan });
		leaving.current = true;
		close();
		show({ text: t(old ? 'chores.absence.changed' : 'chores.absence.saved') });
	}

	const handoverOf = (absence: Omit<AbsenceInput, 'memberName'>) =>
		planHandover({
			chores,
			memberId,
			period: absence,
			members: people,
			absences: [...absences.filter(({ id }) => id !== absence.id), absence],
			zone: flat.timeZone,
		});

	return (
		<Sheet
			title={t(old ? 'chores.absence.change' : 'chores.absence.add')}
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
				{!old && isAdmin && people.length > 1 ? (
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
							min={mayBeOver ? start : laterDay(start, today)}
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
