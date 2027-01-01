import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { dayKeyOf } from '@/core/utils/flat-day';
import { dueDayKey } from '@/features/chores/chore-due-date';
import { choreEffort, choreScheduleMode, diffChoreEdit } from '@/features/chores/chore-edit';
import { choreEditErrorMessage } from '@/features/chores/chore-errors';
import { getChoreStatus } from '@/features/chores/chore-status';
import type { Chore, PlanChore } from '@/features/chores/components/chore-types';
import type { MessageKey } from '@/shared/i18n/message';
import { ActionRow } from '~/components/action-row';
import { ChoreFields, type ChoreValues, useChoreProblem } from '~/components/chore-fields';
import { SheetFallback, useCloseSheet } from '~/components/expense-sheet';
import { MonthPicker } from '~/components/month-picker';
import { RemindRow } from '~/components/remind-row';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, ErrorText } from '~/components/ui';
import { writeError } from '~/lib/api-errors';
import { cadenceFields, cadenceOf } from '~/lib/chore-text';
import { confirm, useKeepEntries } from '~/lib/confirm';
import { useT } from '~/lib/i18n';
import { openReport } from '~/lib/open-report';
import { usePeople } from '~/lib/people';
import { useChores, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { choreRefusal, useChoreActions } from '~/lib/use-chore-actions';
import { useCompleteChore } from '~/lib/use-complete-chore';
import { useIsOpen } from '~/lib/use-is-open';
import { useToday } from '~/lib/use-today';

/** The server says that the round on the sheet is over, or that the chore is gone. */
const ROUND_OVER = new Set([
	'chore_already_completed',
	'chore_occurrence_changed',
	'chore_not_found',
]);

/** A chore of the plan: its fields to change, and below them what else can be done with it. */
export default function ChoreSheet() {
	const t = useT();
	const { id } = useLocalSearchParams<{ id: string }>();
	const chores = useChores();
	const members = useMembers();
	const found = chores.data?.chores.find((chore) => chore.id === id);
	// Stays on the sheet while it slides away after the chore has left the plan.
	const [shown, setShown] = useState(found);
	if (found && found !== shown) setShown(found);
	if (shown && members.data) return <EditChore stored={shown} />;
	return (
		<Sheet title={t('chores.sheet.title')} close={t('shell.ui.close')}>
			<View style={SHEET_BODY}>
				<SheetFallback
					queries={[chores, members]}
					lead={{ key: 'chores.load.plan' }}
					gone="chores.completion.notFound"
				/>
			</View>
		</Sheet>
	);
}

function EditChore({ stored }: { stored: PlanChore }) {
	const t = useT();
	const flat = useFlat();
	const close = useCloseSheet('/chores');
	const show = useSnackbar();
	const { find } = usePeople();
	const isAdmin = useMembers().data?.viewerIsAdmin === true;
	const { save, skip, remove, reload, busy } = useChoreActions();
	const { complete, doneIds } = useCompleteChore();
	const problem = useChoreProblem();
	const isOpen = useIsOpen();
	// The form follows the plan until something is entered or done here. From then on a reload in the
	// background does not move it, so the server can tell that someone else saved meanwhile; then it
	// follows, and what was entered stays.
	const [chore, setChore] = useState(stored);
	const [held, setHeld] = useState(false);
	if (!held && stored !== chore) setChore(stored);
	const [entered, setEntered] = useState<Partial<ChoreValues>>({});
	const values: ChoreValues = {
		title: chore.title,
		memberId: chore.assignedMemberId,
		cadence: cadenceOf(chore),
		dueDay: dueDayKey(chore.nextDueAt, flat.timeZone),
		...entered,
	};
	const assignee = find(chore.assignedMemberId);
	const today = useToday();
	const late = getChoreStatus(chore.nextDueAt, flat.timeZone, today).state === 'overdue';
	const changed = Object.keys(changesOf()).length > 0 || !values.title.trim();
	useKeepEntries(changed && !busy);

	function enter(fields: Partial<ChoreValues>) {
		setHeld(true);
		setEntered((current) => ({ ...current, ...fields }));
		problem.clearFor(fields);
	}

	function finish(text: string) {
		if (isOpen()) close();
		show({ text });
	}

	async function follow() {
		const latest = await reload(chore.id);
		if (latest) setChore(latest);
	}

	function changesOf() {
		const { intervalDays: interval, recurrenceType } = cadenceFields(values.cadence);
		const form = {
			title: values.title,
			assigned: values.memberId ?? '',
			dueDay: values.dueDay,
			interval,
			recurrenceType,
			scheduleMode: choreScheduleMode(chore),
			notes: chore.notes ?? '',
			effort: choreEffort(chore),
		};
		return diffChoreEdit(chore, form, flat.timeZone);
	}

	async function submit() {
		show(null);
		if (!values.title.trim()) return problem.fail('title', t('native.choreTitleMissing'));
		problem.clear();
		const code = await save(chore, changesOf());
		if (code === null) return finish(t('chores.actions.changesSaved'));
		if (code === 'chore_changed') await follow();
		problem.failWith(
			code,
			t(
				code === 'chore_not_found'
					? { key: 'chores.completion.notFound' }
					: writeError(code, choreEditErrorMessage(code)),
			),
		);
	}

	async function finishRound() {
		show(null);
		setHeld(true);
		problem.clear();
		const code = await complete(chore);
		if (code === null) return isOpen() ? close() : undefined;
		if (ROUND_OVER.has(code)) await follow();
	}

	async function act(
		action: (chore: Chore) => Promise<string | null>,
		subject: MessageKey,
		done: string,
	) {
		if (busy) return;
		show(null);
		setHeld(true);
		problem.clear();
		const code = await action(chore);
		if (code === null) return finish(done);
		// Only when the server says the round is over. Without an answer the form keeps its round, so
		// the next tap repeats this request instead of skipping the round of the next person.
		if (ROUND_OVER.has(code)) await follow();
		problem.fail('form', t(choreRefusal(subject, code)));
	}

	const { title } = chore;
	return (
		<Sheet
			title={t('chores.sheet.title')}
			close={t('shell.ui.close')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{problem.textOf('form')}</ErrorText>
					<Button
						size="large"
						label={t(
							changed
								? 'chores.form.saveChanges'
								: !assignee || assignee.id === flat.memberId
									? 'chores.sheet.complete'
									: 'chores.sheet.completeForOther',
						)}
						busy={busy === 'save' || doneIds.has(chore.id)}
						disabled={busy === 'skip' || busy === 'remove'}
						onPress={() => void (changed ? submit() : finishRound())}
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
					values={values}
					onChange={enter}
					problem={problem}
					autoFocus={false}
					dueLabel={t('chores.form.due')}
					dayPicker={
						<MonthPicker
							value={values.dueDay}
							min={dayKeyOf(new Date(today), flat.timeZone)}
							onChange={(dueDay) => enter({ dueDay })}
						/>
					}
				/>
				<View>
					{late && assignee?.active && assignee.id !== flat.memberId && !stored.assigneeAbsent ? (
						<RemindRow choreId={chore.id} person={assignee} />
					) : null}
					<ActionRow
						title={t('chores.row.skipConfirm')}
						busy={busy === 'skip'}
						onPress={() =>
							confirm(t, {
								title: t('chores.row.skipTitle', { title }),
								body: changed
									? `${t('chores.row.skipBody')}\n\n${t('native.choreEditsLost')}`
									: t('chores.row.skipBody'),
								action: t('chores.row.skip'),
								onConfirm: () =>
									void act(
										skip,
										'chores.errors.skipSubject',
										t('chores.actions.skipped', { title }),
									),
							})
						}
					/>
					{chore.authorMemberId === flat.memberId ? null : (
						<ActionRow title={t('native.report')} onPress={() => openReport('chore', chore.id)} />
					)}
					{isAdmin ? (
						<ActionRow
							title={t('chores.sheet.remove')}
							destructive
							busy={busy === 'remove'}
							onPress={() =>
								confirm(t, {
									title: t('chores.row.removeTitle', { title }),
									body: t('chores.row.removeBody'),
									action: t('chores.row.removeConfirm'),
									onConfirm: () =>
										void act(
											remove,
											'chores.errors.removeSubject',
											t('chores.actions.removedNamed', { title }),
										),
								})
							}
						/>
					) : null}
				</View>
			</ScrollView>
		</Sheet>
	);
}
