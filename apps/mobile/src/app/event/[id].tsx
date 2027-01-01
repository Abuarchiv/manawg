import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import { recurrenceLabel } from '@/features/events/components/recurrence-label';
import { formatEventTimeOfDay } from '@/features/events/events';
import { eventThing } from '@/shared/things';
import { ExpenseSheet, SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { LeadCard, LeadPhoto, LeadWords, PersonPanel } from '~/components/lead';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText, Typography } from '~/components/ui';
import { confirm } from '~/lib/confirm';
import { opening, plannedDay } from '~/lib/day-label';
import { dateAt, dateOf, dayOf } from '~/lib/event-dates';
import { useHiddenMembers } from '~/lib/hidden-members';
import { locale, useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { usePeople } from '~/lib/people';
import { useEvent, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useEventActions } from '~/lib/use-event-actions';
import { useIsOpen } from '~/lib/use-is-open';
import { useNow } from '~/lib/use-today';

/** An event to read: what and when, below it where, how often and who entered it. */
export default function EventDetail() {
	const t = useT();
	const { id, start } = useLocalSearchParams<{ id: string; start?: string }>();
	const query = useEvent(id);
	const found = query.data?.event;
	// Stays on the sheet while it slides away after the event is gone.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	const event = found ?? shown;
	return (
		<ExpenseSheet title={t('events.edit.titleEvent')} home="/chores">
			{event ? (
				<Details event={event} start={start} gone={query.data?.event === null} />
			) : (
				<SheetFallback
					queries={[query]}
					lead={{ key: 'events.load.events' }}
					gone="events.errors.gone"
				/>
			)}
		</ExpenseSheet>
	);
}

function Details({
	event,
	start,
	gone,
}: {
	event: CalendarEvent;
	start: string | undefined;
	/** The event is deleted; `event` is what it was. */
	gone: boolean;
}) {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const show = useSnackbar();
	const close = useCloseSheet('/chores');
	const isOpen = useIsOpen();
	const now = useNow();
	const { find } = usePeople();
	const { hidden } = useHiddenMembers();
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const { changeDate, remove, busy } = useEventActions();
	const [error, setError] = useState<string | null>(null);

	// The sheet stays with the date it was opened on, so "only this date" never means another one.
	const [opened] = useState(() => dateOf(event, start, now, flat.timeZone));
	const left = opened.recurring
		? dateAt(event, opened.startsAt, flat.timeZone)
		: dateOf(event, start, now, flat.timeZone);
	const date = left ?? opened;
	const { title, location, description } = event;
	const thing = eventThing(title, locale);
	const author = event.createdByMemberId;
	const creator = find(author);
	const isOwn = author === flat.memberId;
	// The server lets only its creator and the admins of the flat change an event.
	const canChange = isOwn || isAdmin;

	async function drop(onlyDate: boolean) {
		setError(null);
		const refusal = await (onlyDate ? changeDate(event, date.startsAt, null) : remove(event));
		if (refusal) {
			const text = t(refusal.text);
			return isOpen() ? setError(text) : show({ text });
		}
		close();
		show({ text: t(onlyDate ? 'events.toast.removed' : 'events.toast.deleted') });
	}

	const day = opening(plannedDay(dayOf(date), now));

	function askDrop() {
		if (date.recurring) {
			return Alert.alert(t('events.deleteDialog.titleEvent'), `${title}\n${day}`, [
				{ text: t('native.cancel'), style: 'cancel' },
				{
					text: t('events.edit.deleteOccurrence'),
					style: 'destructive',
					onPress: () => void drop(true),
				},
				{
					text: t('events.edit.deleteSeries'),
					style: 'destructive',
					onPress: () => void drop(false),
				},
			]);
		}
		const series = event.recurrence !== null;
		confirm(t, {
			title: t(series ? 'events.deleteDialog.titleSeries' : 'events.deleteDialog.titleEvent'),
			body: t('events.deleteDialog.description', { kind: series ? 'series' : 'single', title }),
			action: t(series ? 'events.edit.deleteSeries' : 'events.edit.deleteEvent'),
			onConfirm: () => void drop(false),
		});
	}

	// While it is busy, the sheet is on its way out after its own delete.
	if (!busy && (gone || !left)) return <SheetFallback queries={[]} gone="events.errors.gone" />;

	const words = (
		<>
			<Typography variant="card" accessibilityRole="header" android_hyphenationFrequency="normal">
				{title}
			</Typography>
			<Typography style={{ marginTop: 6 }}>{day}</Typography>
			<Typography color="mutedForeground">
				{opening(t(formatEventTimeOfDay(date, locale)))}
			</Typography>
		</>
	);
	return (
		<>
			<PersonPanel name={creator?.name ?? null}>
				<LeadCard center>
					{thing ? <LeadPhoto thing={thing} /> : null}
					{thing ? <LeadWords>{words}</LeadWords> : words}
				</LeadCard>
			</PersonPanel>
			<View style={{ gap: 12 }}>
				{location ? <Fact label={t('events.form.location')}>{location}</Fact> : null}
				{event.recurrence ? (
					<Fact label={t('events.recurrence.label')}>
						{opening(t(recurrenceLabel(event.recurrence)))}
					</Fact>
				) : null}
				{description ? <Fact label={t('events.form.note')}>{description}</Fact> : null}
				{creator ? (
					<Typography variant="meta" color="mutedForeground">
						{t('events.edit.createdBy', { name: creator.name })}
					</Typography>
				) : null}
				{canChange ? null : (
					<Typography variant="meta" color="mutedForeground">
						{t('events.edit.readOnly')}
					</Typography>
				)}
			</View>
			{canChange ? (
				<View style={{ gap: 12 }}>
					<ErrorText>{error}</ErrorText>
					{/* The words of a hidden member would be saved as "Hidden". */}
					{author && hidden.has(author) ? null : (
						<Button
							variant="secondary"
							size="large"
							label={t('events.edit.edit')}
							disabled={busy}
							onPress={() =>
								router.navigate({
									pathname: '/new-event',
									params: { id: event.id, ...(date.recurring ? { start: date.startsAt } : {}) },
								})
							}
						/>
					)}
					<Button
						variant="plain"
						label={t('events.actions.delete')}
						busy={busy}
						onPress={askDrop}
					/>
				</View>
			) : null}
			{isOwn ? null : (
				<Button
					variant="plain"
					label={t('native.report')}
					onPress={() => openReport('event', event.id)}
				/>
			)}
		</>
	);
}

function Fact({ label, children }: { label: string; children: string }) {
	return (
		<View accessible>
			<Typography variant="meta" color="mutedForeground">
				{label}
			</Typography>
			<Typography variant="strong">{children}</Typography>
		</View>
	);
}
