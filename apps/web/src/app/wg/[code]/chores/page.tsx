'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { ActionNoticeBanner } from '@/components/wg/ActionNoticeBanner';
import { CreateMenu } from '@/components/wg/CreateMenu';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { StageSheet } from '@/components/wg/Stage';
import { useWg } from '@/components/wg/WgContextProvider';
import { dayKeyOf } from '@/core/utils/flat-day';
import { AwayRow } from '@/features/chores/components/AwayRow';
import { ChoreCalendar } from '@/features/chores/components/ChoreCalendar';
import {
	ChoreListEmpty,
	EmptyStage,
	StarterBar,
} from '@/features/chores/components/ChoreListEmpty';
import { ChorePlan } from '@/features/chores/components/ChorePlan';
import { ChoresHeader } from '@/features/chores/components/ChoresHeader';
import type { PlanChore } from '@/features/chores/components/chore-types';
import { DivideRow } from '@/features/chores/components/DivideRow';
import { FairnessRow, FairnessSheet } from '@/features/chores/components/FairnessSheet';
import { ListSkeleton } from '@/features/chores/components/ListSkeleton';
import { RestartPlan } from '@/features/chores/components/RestartPlan';
import { useChoresPage } from '@/features/chores/hooks/use-chores-page';
import { pendingKeys } from '@/features/chores/pending-keys';
import { useNewParam } from '@/shared/lib/use-new-param';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';
import { usePlanEvents } from './_hooks/use-plan-events';

const loadConfirm = () =>
	import('@/components/ui/ConfirmDialog').then((module) => module.ConfirmDialog);
const ConfirmDialog = dynamic(whenOnline(loadConfirm), { ssr: false });
const loadComplete = () =>
	import('@/features/chores/components/ChoreCompleteDialog').then(
		(module) => module.ChoreCompleteDialog,
	);
const ChoreCompleteDialog = dynamic(whenOnline(loadComplete), { ssr: false });
// Closed on arrival, so the forms load after the plan is on screen.
const ChoreForm = dynamic(
	whenOnline(() =>
		import('@/features/chores/components/ChoreForm').then((module) => module.ChoreForm),
	),
	{ ssr: false },
);
const ChoreEditDrawer = dynamic(
	whenOnline(() =>
		import('@/features/chores/components/ChoreEditDrawer').then((module) => module.ChoreEditDrawer),
	),
	{ ssr: false },
);
const loadAbsences = () =>
	import('@/features/chores/components/AbsenceSheet').then((module) => module.AbsenceSheet);
const AbsenceSheet = dynamic(whenOnline(loadAbsences), { ssr: false });
const loadChore = () =>
	import('@/features/chores/components/ChoreSheet').then((module) => module.ChoreSheet);
const ChoreSheet = dynamic(whenOnline(loadChore), { ssr: false });

export default function ChoresPage() {
	usePreload(loadChore);
	usePreload(loadConfirm);
	usePreload(loadComplete);
	usePreload(loadAbsences);
	const t = useTranslations('chores.page');
	const tRow = useTranslations('chores.row');
	const { wg, members, identity, isAdmin } = useWg();
	const plan = useChoresPage();
	const events = usePlanEvents(plan.weeks.flat().map(({ key }) => key));
	const tEvents = useTranslations('events.page');
	const tNew = useTranslations('shell.create');
	const { actions, actionError, chores, create, memberLookup, loadError } = plan;
	const [day, setDay] = useState<string | null>(null);
	/** The calendar shows the next week, and the plan only that one. */
	const [turned, setTurned] = useState(false);
	const [sheet, setSheet] = useState<{
		id: string;
		open: boolean;
		photo: HTMLElement | null;
		done?: boolean | undefined;
	}>();
	const [editId, setEditId] = useState<string | null>(null);
	const [confirm, setConfirm] = useState<{ kind: 'skip' | 'remove'; chore: PlanChore } | null>(
		null,
	);
	const [fairnessOpen, setFairnessOpen] = useState(false);
	const completedRef = useRef<string | null>(null);

	useNewParam((kind) => {
		if (kind === 'event') events.create(null);
		else create.setShowForm(true);
	});
	// The month calendar leads to a chore itself, not only to its row.
	useNewParam((id) => setSheet({ id, open: true, photo: null }), 'chore');

	const find = (id: string | null | undefined) => chores.find((chore) => chore.id === id);
	const closeSheet = () => setSheet((current) => current && { ...current, open: false });
	const sheetChore = find(sheet?.id);
	const late = find(actions.completeConfirmId);
	const empty = !plan.initialLoading && chores.length === 0;
	// Without chores the plan still shows what is on the calendar.
	const bare = empty && events.byDay.size === 0;
	// The last chore can go while the next week is shown, and the calendar with it.
	const narrowed = !bare && (day !== null || turned);
	const starting = !plan.showSkeleton && (empty || plan.starter.active) && !loadError && !narrowed;
	const roster = plan.activeMembers;

	const actionErrorVisible =
		Boolean(actionError) && !create.showForm && !actions.completeConfirmId && !editId;
	// The error is shown at the top; someone further down the list would not see it otherwise.
	useEffect(() => {
		if (actionErrorVisible) {
			document.getElementById('chore-action-error')?.scrollIntoView({ block: 'nearest' });
		}
	}, [actionErrorVisible]);

	const confirmDialog = confirm && (
		<ConfirmDialog
			open
			onClose={() => setConfirm(null)}
			onConfirm={() => {
				closeSheet();
				if (confirm.kind === 'skip') void actions.handleSkip(confirm.chore);
				else void actions.handleRemove(confirm.chore.id);
			}}
			title={tRow(`${confirm.kind}Title`, { title: confirm.chore.title })}
			description={tRow(`${confirm.kind}Body`)}
			confirmLabel={tRow(`${confirm.kind}Confirm`)}
			variant={confirm.kind === 'remove' ? 'danger' : 'default'}
		/>
	);

	return (
		<div className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col">
			<ChoresHeader
				itemCount={chores.length}
				loading={plan.showSkeleton}
				health={!plan.showSkeleton && chores.length > 0 ? plan.health : null}
			/>
			<output aria-live="polite" className="sr-only">
				{actions.announcement}
			</output>
			<StageSheet>
				{bare && !loadError ? (
					<EmptyStage />
				) : (
					<ChoreCalendar
						weeks={plan.weeks}
						turned={turned}
						onTurn={(next) => {
							// The picked day is on the leaf that leaves.
							setDay(null);
							setTurned(next);
						}}
						eventDays={events.days}
						action={
							<Link
								href={`/wg/${encodeURIComponent(wg.shareCode)}/calendar`}
								prefetch
								className={buttonVariants({ variant: 'secondary', size: 'sm' })}
							>
								{tEvents('month')}
							</Link>
						}
						todayKey={dayKeyOf(new Date(), wg.timeZone)}
						selected={day}
						onSelect={setDay}
						nameOf={(chore) =>
							chore.assignedMemberId ? memberLookup(chore.assignedMemberId).name : null
						}
					/>
				)}
				<div className="flex flex-col gap-3 empty:hidden">
					{events.notice}
					{actionErrorVisible && (
						<Alert
							variant="destructive"
							id="chore-action-error"
							className="scroll-mt-[min(24rem,50dvh)]"
						>
							<AlertDescription>{actionError}</AlertDescription>
						</Alert>
					)}
					{plan.actionNotice && (
						<ActionNoticeBanner notice={{ tone: 'success', message: plan.actionNotice }} />
					)}
					{!loadError && events.loadError && (
						<LoadErrorBanner
							message={events.loadError}
							onRetry={() => void events.reload()}
							busy={events.loading}
							retryLabel={t('reload')}
						/>
					)}
					{loadError && (
						<LoadErrorBanner
							message={loadError}
							onRetry={() => void plan.load(true)}
							busy={plan.initialLoading || plan.refreshing}
							retryLabel={t('reload')}
						/>
					)}
				</div>
				{!plan.showSkeleton && !empty && !narrowed && !plan.starter.active && (
					<>
						<RestartPlan restart={plan.restart} nameOf={(id) => memberLookup(id).name} />
						<DivideRow divide={plan.divide} />
					</>
				)}
				{plan.showSkeleton ? (
					<ListSkeleton />
				) : bare ? null : (
					<ChorePlan
						plan={plan}
						events={narrowed ? events.onDay : events.byDay}
						eventsLoading={events.loading}
						memberId={identity.memberId}
						day={plan.weeks.flat().find((entry) => entry.key === day)}
						week={turned ? plan.weeks[1] : undefined}
						onShowAll={() => (day ? setDay(null) : setTurned(false))}
						onAdd={() => {
							if (day) create.changeFields({ dueDay: day });
							create.setShowForm(true);
						}}
						onOpen={(id, photo, done) => {
							completedRef.current = null;
							setSheet({ id, open: true, photo, done });
						}}
						onSkip={(chore) => setConfirm({ kind: 'skip', chore })}
					/>
				)}
				{starting && (
					<ChoreListEmpty starter={plan.starter} onOwn={() => create.setShowForm(true)} />
				)}
				{!plan.showSkeleton && !narrowed && (!bare || plan.absences.items.length > 0) && (
					<div className="-mt-4 flex flex-col">
						<AwayRow absences={plan.absences} />
						{!empty && (
							<FairnessRow
								completions={plan.recentCompletions}
								onOpen={() => setFairnessOpen(true)}
							/>
						)}
					</div>
				)}
			</StageSheet>

			<ChoreSheet
				open={Boolean(sheet?.open)}
				onClose={closeSheet}
				chore={sheetChore}
				photo={sheet?.photo ?? null}
				done={sheet?.done ?? false}
				gone={() => completedRef.current === sheet?.id}
				assignee={memberLookup(sheetChore?.assignedMemberId ?? null).name}
				isMine={sheetChore?.assignedMemberId === identity.memberId}
				isAdmin={isAdmin}
				busy={sheetChore ? plan.choreBusy(sheetChore) : false}
				completing={sheetChore ? plan.isPending(sheetChore.id) : false}
				completed={sheetChore ? plan.isPending(pendingKeys.completed(sheetChore.id)) : false}
				nextAssignee={(sheetChore && plan.nextAssigneeByChoreId.get(sheetChore.id)) ?? null}
				onComplete={(chore, doneAt) =>
					void actions.handleComplete(
						chore,
						(completed) => {
							if (completed) completedRef.current = chore.id;
							// While the request ran, the sheet may have moved on to another chore.
							setSheet((current) =>
								current?.id === chore.id ? { ...current, open: false } : current,
							);
						},
						doneAt,
					)
				}
				onUndo={(chore) => {
					closeSheet();
					actions.handleUndo(chore);
				}}
				onTakeOver={(chore) => {
					closeSheet();
					void actions.handleTakeOver(chore);
				}}
				onSwap={(chore) => {
					closeSheet();
					void actions.handleSwapRequest(chore);
				}}
				onSkip={(chore) => setConfirm({ kind: 'skip', chore })}
				onRemove={(chore) => setConfirm({ kind: 'remove', chore })}
				onEdit={(chore) => {
					closeSheet();
					setEditId(chore.id);
				}}
			>
				{sheet?.open && confirmDialog}
			</ChoreSheet>
			{!(sheet?.open && sheetChore) && confirmDialog}
			{late && (
				<ChoreCompleteDialog
					open
					title={late.title}
					busy={plan.choreBusy(late)}
					error={actionError}
					nextAssignee={plan.nextAssigneeByChoreId.get(late.id) ?? null}
					notes={late.notes ?? null}
					onCancel={actions.cancelComplete}
					onConfirm={() => void actions.handleComplete(late)}
				/>
			)}
			<ChoreEditDrawer
				chore={find(editId)}
				onClose={() => setEditId(null)}
				members={roster}
				absences={plan.absences.items}
				pending={editId ? plan.isPending(pendingKeys.edit(editId)) : false}
				error={editId ? actionError : null}
				onSave={async (base, changes) => {
					const result = await actions.handleEdit(base, changes);
					if (result === 'saved') setEditId(null);
					return result;
				}}
			/>
			<AbsenceSheet
				absences={plan.absences}
				loadError={loadError}
				members={isAdmin ? roster : roster.filter((member) => member.id === identity.memberId)}
				currentMemberId={identity.memberId}
				isAdmin={isAdmin}
			/>
			<FairnessSheet
				open={fairnessOpen}
				onClose={() => setFairnessOpen(false)}
				fairness={plan.fairness}
				suggested={create.suggestedAssignee}
				members={members.filter(
					(member) => member.active || (plan.recentCompletions[member.id] ?? 0) > 0,
				)}
				completions={plan.recentCompletions}
				currentMemberId={identity.memberId}
			/>
			<ChoreForm
				open={create.showForm}
				onClose={() => create.setShowForm(false)}
				error={actionError}
				values={create.values}
				onChange={create.changeFields}
				titleInputRef={create.titleInputRef}
				members={roster}
				awayIds={create.awayIds}
				pending={plan.choreAddPending}
				onSubmit={() => void create.add()}
			>
				{create.pendingSuggestion && (
					<Alert>
						<AlertDescription>
							<p>{t('draftKept')}</p>
							<Button
								type="button"
								variant="outline"
								onClick={() => create.setConfirmSuggestion(true)}
								disabled={plan.choreAddPending}
								className="text-foreground"
							>
								{t('discardDraftAndTake', { title: create.pendingSuggestion.title })}
							</Button>
						</AlertDescription>
					</Alert>
				)}
				{create.confirmSuggestion && (
					<ConfirmDialog
						open
						onClose={() => create.setConfirmSuggestion(false)}
						onConfirm={() => {
							if (create.pendingSuggestion) create.applyChoreSuggestion(create.pendingSuggestion);
						}}
						title={t('discardTitle')}
						description={t('discardBody')}
						confirmLabel={t('discardConfirm')}
						cancelLabel={t('discardKeep')}
					/>
				)}
			</ChoreForm>
			{events.sheets}
			{starting && plan.starter.count > 0 ? (
				<StarterBar starter={plan.starter} />
			) : (
				<CreateMenu
					label={tNew('label')}
					choices={[
						{ thing: 'spray', label: tNew('chore'), onSelect: () => create.setShowForm(true) },
						{ thing: 'gift', label: tNew('event'), onSelect: () => events.create(day) },
					]}
				/>
			)}
		</div>
	);
}
