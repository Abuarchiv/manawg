'use client';
import { Plus } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ItemGroup } from '@/components/ui/item';
import { ActionNoticeBanner } from '@/components/wg/ActionNoticeBanner';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { OfflineQueueNotice } from '@/components/wg/OfflineQueueNotice';
import { SubNav } from '@/components/wg/SubNav';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { useWg } from '@/components/wg/WgContextProvider';
import { AbsencePanel } from '@/features/chores/components/AbsencePanel';
import { ChoreForm } from '@/features/chores/components/ChoreForm';
import { ChoreListEmpty } from '@/features/chores/components/ChoreListEmpty';
import { ChoreRow } from '@/features/chores/components/ChoreRow';
import { ChoresHeader } from '@/features/chores/components/ChoresHeader';
import { FairnessPanel } from '@/features/chores/components/FairnessPanel';
import { ListSkeleton } from '@/features/chores/components/ListSkeleton';
import { useChoresPage } from '@/features/chores/hooks/use-chores-page';
import { pendingKeys } from '@/features/chores/pending-keys';
import { useMessage } from '@/shared/i18n/message';

const ConfirmDialog = dynamic(() =>
	import('@/components/ui/ConfirmDialog').then((module) => module.ConfirmDialog),
);

export default function ChoresPage() {
	const t = useTranslations('chores.page');
	const render = useMessage();
	const { wg, members, identity, isAdmin } = useWg();
	const {
		absenceAddPending,
		absenceEnd,
		absenceError,
		absenceParam,
		absenceListError,
		absenceMemberId,
		absenceReason,
		absenceStart,
		absences,
		absencesPanelActive,
		absentMemberIds,
		actionError,
		actionNotice,
		activeMembers,
		add,
		addAbsence,
		applyChoreSuggestion,
		applyQuickChore,
		cancelComplete,
		choreAddPending,
		choreGroups,
		completeConfirmId,
		confirmSuggestion,
		fairness,
		flashAbsenceId,
		handleAssignedMemberIdChange,
		handleComplete,
		handleEdit,
		handleIntervalPresetSelect,
		handleRecurrenceUnitToggle,
		handleRemove,
		handleSkip,
		handleSwapRequest,
		handleTakeOver,
		health,
		hiddenAbsenceCount,
		highlightedId,
		initialLoading,
		isPending,
		items,
		load,
		loadError,
		memberLookup,
		monthCompletions,
		newAssigned,
		newEffort,
		newFirstDue,
		newInterval,
		newNotes,
		newRecurrenceType,
		newScheduleMode,
		newTitle,
		nextAssigneeByChoreId,
		overdueFilter,
		ownDueCount,
		pendingSuggestion,
		queuedCount,
		refreshing,
		removeAbsence,
		setAbsenceEnd,
		setAbsenceMemberId,
		setAbsenceReason,
		setAbsenceStart,
		setConfirmSuggestion,
		setNewEffort,
		setNewFirstDue,
		setNewNotes,
		setNewScheduleMode,
		setNewTitle,
		setShowForm,
		showForm,
		showSkeleton,
		swapRequestedIds,
		titleInputRef,
		visibleAbsences,
	} = useChoresPage();
	const wgBaseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;
	const actionErrorVisible = Boolean(actionError) && !showForm && !completeConfirmId;
	// The error is shown at the top; someone at the absence form below would not see it otherwise.
	useEffect(() => {
		if (actionErrorVisible) {
			document.getElementById('chore-action-error')?.scrollIntoView({ block: 'nearest' });
		}
	}, [actionErrorVisible]);

	return (
		<div data-household-content className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-3">
			<SubNav liveCount={ownDueCount} />
			<ChoresHeader
				itemCount={items.length}
				loading={showSkeleton}
				health={!showSkeleton && items.length > 0 ? health : null}
			/>
			<ChoreForm
				open={showForm}
				onClose={() => setShowForm(false)}
				error={actionError}
				title={newTitle}
				onTitleChange={setNewTitle}
				titleInputRef={titleInputRef}
				interval={newInterval}
				recurrenceType={newRecurrenceType}
				onRecurrenceUnitToggle={handleRecurrenceUnitToggle}
				onIntervalPresetSelect={handleIntervalPresetSelect}
				firstDueDate={newFirstDue}
				onFirstDueDateChange={setNewFirstDue}
				scheduleMode={newScheduleMode}
				onScheduleModeChange={setNewScheduleMode}
				effort={newEffort}
				onEffortChange={setNewEffort}
				notes={newNotes}
				onNotesChange={setNewNotes}
				assignedMemberId={newAssigned}
				onAssignedMemberIdChange={handleAssignedMemberIdChange}
				members={activeMembers}
				pending={choreAddPending}
				onSubmit={() => void add()}
			>
				{pendingSuggestion && (
					<Alert>
						<AlertDescription>
							<p>{t('draftKept')}</p>
							<Button
								type="button"
								variant="outline"
								onClick={() => setConfirmSuggestion(true)}
								disabled={choreAddPending}
								className="h-auto whitespace-normal text-foreground"
							>
								{t('discardDraftAndTake', { title: pendingSuggestion.title })}
							</Button>
						</AlertDescription>
					</Alert>
				)}
				{confirmSuggestion && (
					<ConfirmDialog
						open
						onClose={() => setConfirmSuggestion(false)}
						onConfirm={() => {
							if (pendingSuggestion) applyChoreSuggestion(pendingSuggestion);
						}}
						title={t('discardTitle')}
						description={t('discardBody')}
						confirmLabel={t('discardConfirm')}
						cancelLabel={t('discardKeep')}
					/>
				)}
			</ChoreForm>
			{actionErrorVisible && (
				<Alert variant="destructive" id="chore-action-error" className="scroll-mt-24">
					<AlertDescription>{actionError}</AlertDescription>
				</Alert>
			)}
			{actionNotice && <ActionNoticeBanner notice={{ tone: 'success', message: actionNotice }} />}
			{queuedCount > 0 && (
				<output aria-live="polite">
					<OfflineQueueNotice queuedCount={queuedCount} />
				</output>
			)}
			{loadError && (
				<LoadErrorBanner
					message={loadError}
					onRetry={() => void load(true)}
					busy={initialLoading || refreshing}
					retryLabel={t('reload')}
				/>
			)}

			{showSkeleton ? (
				<ListSkeleton />
			) : (loadError && items.length === 0) || (items.length === 0 && !initialLoading) ? (
				<ChoreListEmpty
					loadFailed={items.length === 0 && Boolean(loadError)}
					onQuickChore={applyQuickChore}
				/>
			) : (
				<div id="chore-list" className="flex flex-col gap-4">
					{overdueFilter.active && (
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-xs text-muted-foreground">{t('overdueOnly')}</p>
							<Button variant="outline" size="sm" onClick={overdueFilter.showAll}>
								{t('showAll')}
							</Button>
						</div>
					)}
					{choreGroups.map((group) => (
						<section
							key={group.key}
							aria-labelledby={`chore-group-${group.key}`}
							className="flex flex-col gap-2"
						>
							<h2
								id={`chore-group-${group.key}`}
								className="text-meta font-medium text-muted-foreground"
							>
								{render(group.label)}
							</h2>
							<ItemGroup
								aria-label={render(group.label)}
								className="gap-0 divide-y overflow-hidden rounded-xl border"
							>
								{group.chores.map((chore) => (
									<ChoreRow
										key={chore.id}
										chore={chore}
										isAdmin={isAdmin}
										assignee={memberLookup(chore.assignedMemberId)}
										members={activeMembers}
										isMine={chore.assignedMemberId === identity.memberId}
										isPending={isPending(chore.id)}
										isSwapPending={isPending(pendingKeys.swap(chore.id))}
										isSwapRequested={swapRequestedIds.has(chore.id)}
										isSkipPending={isPending(pendingKeys.skip(chore.id))}
										isTakePending={isPending(pendingKeys.take(chore.id))}
										isEditPending={isPending(pendingKeys.edit(chore.id))}
										isCompleteArmed={completeConfirmId === chore.id}
										completeError={actionError}
										nextAssignee={nextAssigneeByChoreId.get(chore.id) ?? null}
										onCancelComplete={cancelComplete}
										onComplete={handleComplete}
										onSkip={handleSkip}
										onSwapRequest={handleSwapRequest}
										onTakeOver={handleTakeOver}
										onEdit={handleEdit}
										onRemove={handleRemove}
										highlighted={highlightedId === chore.id}
									/>
								))}
							</ItemGroup>
						</section>
					))}
				</div>
			)}
			{!showSkeleton && items.length > 0 && (
				<FairnessPanel
					fairness={fairness}
					monthCompletions={monthCompletions}
					members={members.map((member) => ({ id: member.id, name: member.name }))}
					currentMemberId={identity.memberId}
				/>
			)}
			{!showSkeleton && (items.length > 0 || absences.length > 0 || absencesPanelActive) && (
				<AbsencePanel
					active={absencesPanelActive}
					absentCount={absentMemberIds.length}
					// The API allows absences only for oneself or as admin.
					members={
						isAdmin ? activeMembers : activeMembers.filter((m) => m.id === identity.memberId)
					}
					memberId={absenceMemberId}
					onMemberIdChange={setAbsenceMemberId}
					start={absenceStart}
					onStartChange={setAbsenceStart}
					end={absenceEnd}
					onEndChange={setAbsenceEnd}
					reason={absenceReason}
					onReasonChange={setAbsenceReason}
					pending={absenceAddPending}
					onAdd={() => void addAbsence()}
					hiddenCount={hiddenAbsenceCount}
					totalCount={absences.length}
					allAbsencesHref={`${wgBaseHref}/chores?panel=absences`}
					visibleAbsences={visibleAbsences}
					currentMemberId={identity.memberId}
					isAdmin={isAdmin}
					highlightedAbsenceId={absenceParam}
					flashedAbsenceId={flashAbsenceId}
					onRemove={(id) => void removeAbsence(id)}
					isPending={isPending}
					error={absenceError}
					listError={absenceListError}
				/>
			)}
			<ThumbAction>
				<Button type="button" className="min-h-11 w-full" onClick={() => setShowForm(true)}>
					<Plus data-icon="inline-start" aria-hidden />
					{t('add')}
				</Button>
			</ThumbAction>
		</div>
	);
}
