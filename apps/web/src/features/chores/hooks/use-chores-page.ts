import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { countOwnDueChores } from '@/components/wg/own-due-chores';
import { useWg } from '@/components/wg/WgContextProvider';
import { refreshCachedFetch } from '@/core/hooks/use-cached-fetch';
import { usePendingSet } from '@/core/hooks/use-pending-set';
import { weekStartOf } from '@/core/utils/week-start';
import {
	type AbsenceInput,
	getAbsentAssigneeChoreIds,
	getAbsentMemberIds,
} from '@/features/chores/absence';
import type { NextAssignee } from '@/features/chores/chore-completion';
import { buildChoreFairness, predictNextAssigneeId } from '@/features/chores/chore-fairness';
import { getChorePlanHealth, groupChoresForPlan } from '@/features/chores/chore-status';
import { planWeeks } from '@/features/chores/chore-week';
import type { Chore, PlanChore } from '@/features/chores/components/chore-types';
import { pendingKeys } from '@/features/chores/pending-keys';
import type { MemberInfo } from '@/shared/lib/member-types';
import type { ChorePageContext } from './chore-page-context';
import { useAbsenceFormState, useAbsences } from './use-absences';
import { useChoreActions } from './use-chore-actions';
import { useChoreCreate } from './use-chore-create';
import { useChoreDivide } from './use-chore-divide';
import { useChoreRestart } from './use-chore-restart';
import { useChoreStarter } from './use-chore-starter';
import { useChoresData } from './use-chores-data';
import { useHandover } from './use-handover';

/** Delay before a deep-linked row is scrolled into view, so the list has laid out. */
const SCROLL_DELAY_MS = 80;
/** How long a deep-linked row stays highlighted. */
const FLASH_MS = 2500;

function withAbsences(chores: Chore[], absences: AbsenceInput[], zone: string): PlanChore[] {
	const absentAssigneeChoreIds = getAbsentAssigneeChoreIds(chores, absences, zone);
	return chores.map((chore) => ({
		...chore,
		assigneeAbsent: absentAssigneeChoreIds.has(chore.id),
	}));
}

/** The chore plan page: ties loading, creating, actions and absences together and derives the view. */
export function useChoresPage() {
	const { wg, members, identity } = useWg();
	const toast = useToast();
	const t = useTranslations('chores.shared');
	const tCommon = useTranslations('common');
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const searchParams = useSearchParams();
	const highlightParam = searchParams.get('highlight');
	const prefillTitle = searchParams.get('title');
	const overdueFilterActive = searchParams.get('filter') === 'overdue';
	const absencesPanelActive = searchParams.get('panel') === 'absences';
	const absenceParam = searchParams.get('absence');
	const [actionError, setActionError] = useState<string | null>(null);
	const [actionNotice, setActionNotice] = useState<string | null>(null);
	const { isPending, start: startPending, end: endPending } = usePendingSet();

	const data = useChoresData({ wg, identity, encodedShareCode, setActionNotice });
	const { items, absences, initialLoading, loadError } = data;

	// The number on the tab reads the dashboard, which would learn of a finished chore on focus only.
	const { memberId } = identity;
	const ownDue = initialLoading ? null : countOwnDueChores(items, memberId, wg.timeZone);
	const shownDueRef = useRef(ownDue);
	useEffect(() => {
		if (shownDueRef.current !== null && ownDue !== null && shownDueRef.current !== ownDue)
			void refreshCachedFetch(`/api/wg/${encodedShareCode}/dashboard`, { memberId });
		shownDueRef.current = ownDue;
	}, [ownDue, encodedShareCode, memberId]);

	// A member who moved out ("Auszug") leaves the rotation and every picker.
	// `memberLookup` below still resolves their name from the full roster so the
	// history and past assignments keep displaying correctly.
	const activeMembers = members.filter((m) => m.active);

	const ctx: ChorePageContext = {
		wg,
		identity,
		members,
		activeMembers,
		encodedShareCode,
		toast,
		isPending,
		startPending,
		endPending,
		setActionError,
		setActionNotice,
		items,
		absences,
		updateChores: data.updateChores,
		updateAbsences: data.updateAbsences,
		load: data.load,
		refreshCount: data.refreshCount,
	};

	const absentMemberIds = getAbsentMemberIds(absences, wg.timeZone);
	const fairness = buildChoreFairness({
		members: activeMembers.map((member) => ({ id: member.id, name: member.name })),
		chores: items,
		absentMemberIds,
		timeZone: wg.timeZone,
	});
	const absenceForm = useAbsenceFormState(identity.memberId, wg.timeZone);
	const neverDone = !initialLoading && !loadError && items.every((item) => !item.lastCompletedAt);
	const create = useChoreCreate(ctx, absenceForm, prefillTitle, neverDone);
	const starter = useChoreStarter(ctx);
	const divide = useChoreDivide(ctx);
	const restart = useChoreRestart(ctx);
	const handover = useHandover(ctx);
	const absenceActions = useAbsences(ctx, absenceForm, create.queueEdit, handover.ask);
	const choreActions = useChoreActions(ctx);

	// The highlight is a brief hint, not a selection state: it fades after FLASH_MS.
	const [flashId, setFlashId] = useState<string | null>(null);
	const hasItems = items.length > 0;
	useEffect(() => {
		if (!highlightParam || !hasItems) return;
		setFlashId(highlightParam);
		const scrollTimer = window.setTimeout(() => {
			document.getElementById(`chore-${highlightParam}`)?.scrollIntoView({
				block: 'center',
			});
		}, SCROLL_DELAY_MS);
		const clearTimer = window.setTimeout(() => setFlashId(null), FLASH_MS);
		return () => {
			window.clearTimeout(scrollTimer);
			window.clearTimeout(clearTimer);
		};
	}, [highlightParam, hasItems]);

	// `?filter=overdue` shows only overdue chores until "Alle anzeigen" is tapped.
	const [showAllChores, setShowAllChores] = useState(false);

	// The row exists only after loading; without it in the dependencies the scroll would target nothing.
	const absenceRowExists = absenceParam
		? absences.some((absence) => absence.id === absenceParam)
		: false;
	const [flashAbsenceId, setFlashAbsenceId] = useState<string | null>(null);
	const [absencesOpen, setAbsencesOpen] = useState(false);
	const absencesLinked = !initialLoading && (absencesPanelActive || Boolean(absenceParam));
	useEffect(() => {
		if (absencesLinked) setAbsencesOpen(true);
	}, [absencesLinked]);
	useEffect(() => {
		if (!absencesOpen || !absenceRowExists) return;
		setFlashAbsenceId(absenceParam);
		const scrollTimer = window.setTimeout(() => {
			document.getElementById(`absence-${absenceParam}`)?.scrollIntoView({ block: 'center' });
		}, SCROLL_DELAY_MS);
		const clearTimer = window.setTimeout(() => setFlashAbsenceId(null), FLASH_MS);
		return () => {
			window.clearTimeout(scrollTimer);
			window.clearTimeout(clearTimer);
		};
	}, [absenceParam, absenceRowExists, absencesOpen]);

	function memberLookup(id: string | null): MemberInfo {
		if (!id) return { name: t('nobody'), color: null };
		const m = members.find((x) => x.id === id);
		return { name: m?.name ?? tCommon('unknownPerson'), color: m?.color ?? null };
	}

	const showSkeleton = initialLoading && items.length === 0;
	const { finished } = choreActions;
	const chores = useMemo(
		() => withAbsences(items, absences, wg.timeZone),
		[absences, items, wg.timeZone],
	);
	// A chore that was just done stays in the lists as it was, until its row has gone.
	const listed = useMemo(
		() =>
			withAbsences(
				[
					...items.filter((item) => !finished.has(item.id)),
					...[...finished.values()].map(({ before }) => before),
				],
				absences,
				wg.timeZone,
			),
		[absences, finished, items, wg.timeZone],
	);
	const choreGroups = groupChoresForPlan(listed, identity.memberId, wg.timeZone);
	const overdue = choreGroups.find(({ key }) => key === 'overdue')?.chores ?? [];
	// Once nothing is overdue anymore (e.g. after completing the last one) the full list returns.
	const overdueFilter = {
		active: overdueFilterActive && !showAllChores && overdue.length > 0,
		chores: overdue,
		showAll: () => setShowAllChores(true),
	};
	const nextAssigneeByChoreId = new Map<string, NextAssignee | null>(
		items.map((chore): [string, NextAssignee | null] => {
			const nextAssigneeId = predictNextAssigneeId(
				chore,
				items,
				activeMembers,
				absences,
				wg.timeZone,
			);
			if (!nextAssigneeId) return [chore.id, null];
			const isSelf = nextAssigneeId === identity.memberId;
			return [
				chore.id,
				{ name: isSelf ? identity.name : memberLookup(nextAssigneeId).name, isSelf },
			];
		}),
	);

	/** What a row and the detail sheet show and lock while a request for the chore is running. */
	const choreBusy = (chore: Chore): boolean =>
		[
			chore.id,
			pendingKeys.swap(chore.id),
			pendingKeys.take(chore.id),
			pendingKeys.edit(chore.id),
			pendingKeys.skip(chore.id),
			pendingKeys.undo(chore.id),
		].some(isPending);

	return {
		activeMembers,
		absences: {
			open: absencesOpen,
			setOpen: setAbsencesOpen,
			// With ?absence=<id> the member expects to see that row, not an empty form.
			startWithForm: absencesPanelActive && !absenceParam,
			items: absences,
			loaded: data.absencesLoaded,
			flashId: flashAbsenceId,
			form: absenceForm,
			// Editing the form dismisses the previous save error.
			change: absenceActions.clearAbsenceError,
			cancel: absenceActions.cancelAbsence,
			add: absenceActions.addAbsence,
			adding: isPending(pendingKeys.ABSENCE_ADD),
			save: absenceActions.changeAbsence,
			saving: (id: string) => isPending(pendingKeys.absenceChange(id)),
			remove: absenceActions.removeAbsence,
			removing: (id: string) => isPending(pendingKeys.absenceRemove(id)),
			error: absenceActions.absenceError,
			listError: absenceActions.absenceListError,
			handover,
		},
		actionError,
		actionNotice,
		actions: choreActions,
		choreAddPending: isPending(pendingKeys.CHORE_ADD),
		choreBusy,
		choreGroups,
		chores,
		create,
		divide,
		fairness,
		health: getChorePlanHealth(items, wg.timeZone),
		highlightedId: flashId,
		initialLoading,
		isPending,
		load: data.load,
		loadError,
		memberLookup,
		nextAssigneeByChoreId,
		overdueFilter,
		recentCompletions: data.recentCompletions,
		refreshing: data.refreshing,
		restart,
		showSkeleton,
		starter,
		weeks: planWeeks(chores, data.weekCompletions, wg.timeZone, undefined, weekStartOf(wg)),
	};
}

export type ChoresPageState = ReturnType<typeof useChoresPage>;
