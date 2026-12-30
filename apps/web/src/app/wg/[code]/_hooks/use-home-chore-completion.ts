'use client';

import { useLocale } from 'next-intl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { type ToastAction, useToast } from '@/components/ui/Toast';
import type { Member } from '@/components/wg/WgContextProvider';
import type { TodayImportantItem } from '@/composition/dashboard-insights';
import { pendingChoreCompletions } from '@/core/offline/offline-queue';
import { readOfflineQueue, subscribeOfflineQueueChanges } from '@/core/offline/offline-store';
import {
	type ChoreOccurrence,
	choreCompletionFeedback,
	completionRequestKey,
} from '@/features/chores/chore-completion';
import { getChoreStatus } from '@/features/chores/chore-status';
import { useChoreCompletion } from '@/features/chores/hooks/use-chore-completion';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { dayLabel } from '../_components/day-label';

/** How long the stage shows a finished chore, long enough to read it and to take it back. */
const MOMENT_MS = 6000;
/** The check of a row draws itself and stands for a moment before the row closes. */
const CHECK_MS = 320;
/** Without a new read of the plan, a completion the queue gave up is shown as open again. */
const HANDOVER_MS = 4000;

const NONE: ReadonlySet<string> = new Set();

/** A chore just done here: confirmed by the server, or waiting for the connection. */
export interface DoneChore {
	title: string;
	message: string;
	undo?: ToastAction | undefined;
	waiting?: boolean;
}

/** The stage answers for its own chore; from a row further down it is out of sight. */
export type ChorePlace = 'stage' | 'row';

interface HomeChoreCompletionInput {
	wg: { id: string; shareCode: string; timeZone: string };
	identity: { memberId: string };
	members: Member[];
	/** When the plan on screen was read. */
	readAt: string | undefined;
	reload: () => void;
}

function queuedChoreCompletions(shareCode: string): ReadonlySet<string> {
	return new Set(pendingChoreCompletions(readOfflineQueue(), shareCode).map(completionRequestKey));
}

/** Outcomes after which the row stays gone: the chore moved on, or a reload will say how. */
const ROW_STAYS_GONE: ReadonlySet<string> = new Set([
	'completed',
	'queued',
	'already_completed',
	'occurrence_changed',
	'not_found',
]);

/**
 * Only the member's own chores can be checked off on the start page. As in the cleaning plan:
 * one tap completes and the outcome offers an undo, on the stage for its own chore, as a toast for
 * a row; a late chore asks in the confirm dialog first. The outcome copy is the cleaning plan's.
 */
export function useHomeChoreCompletion({
	wg,
	identity,
	members,
	readAt,
	reload,
}: HomeChoreCompletionInput) {
	const toast = useToast();
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { complete, undoAction } = useChoreCompletion(wg, identity);
	const [confirmItem, setConfirmItem] = useState<TodayImportantItem | null>(null);
	const [pendingChoreId, setPendingChoreId] = useState<string | null>(null);
	const [completeError, setCompleteError] = useState<string | null>(null);
	const [done, setDone] = useState<DoneChore | null>(null);
	const [checkedChoreId, setCheckedChoreId] = useState<string | null>(null);
	// The button that was pressed is gone afterwards; the page looks here for where focus goes on.
	const [settled, setSettled] = useState<{ returnedChoreId?: string } | null>(null);
	/** Takes the notice of the last failed attempt away; the next attempt has its own outcome. */
	const clearFailure = useRef<(() => void) | undefined>(undefined);
	const [queuedUndo, setQueuedUndo] = useState<{ key: string; undo: ToastAction } | null>(null);
	const [queuedOccurrences, setQueuedOccurrences] = useState(NONE);
	const [sentOccurrences, setSentOccurrences] = useState(NONE);
	// Completed on this screen and not yet confirmed by a reload: the row is already gone.
	const [completedOccurrences, setCompletedOccurrences] = useState(NONE);
	const hiddenOccurrences = useMemo(
		() => new Set([...queuedOccurrences, ...sentOccurrences, ...completedOccurrences]),
		[queuedOccurrences, sentOccurrences, completedOccurrences],
	);
	function setCompleted(key: string, hidden: boolean): void {
		setCompletedOccurrences((current) => {
			const next = new Set(current);
			if (hidden) next.add(key);
			else next.delete(key);
			return next;
		});
	}

	// Read from the queue itself: a completion that was discarded or rejected on replay shows its
	// chore again instead of hiding it for the session. One that has left the queue stays hidden
	// until the plan was read again, or a chore just sent would come back as open for a moment.
	const inQueue = useRef(NONE);
	useEffect(() => {
		const update = () => {
			const next = queuedChoreCompletions(wg.shareCode);
			const left = [...inQueue.current].filter((key) => !next.has(key));
			inQueue.current = next;
			setQueuedOccurrences(next);
			if (left.length === 0) return;
			setSentOccurrences(new Set(left));
			// It has been sent, so the line that promises it goes.
			setDone((current) => (current?.waiting ? null : current));
		};
		update();
		const unsubscribeQueueChanges = subscribeOfflineQueueChanges(update);
		window.addEventListener('manawg:offline-synced', update);
		return () => {
			unsubscribeQueueChanges();
			window.removeEventListener('manawg:offline-synced', update);
		};
	}, [wg.shareCode]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: a new read of the plan ends the wait
	useEffect(() => setSentOccurrences(NONE), [readAt]);
	useEffect(() => {
		if (sentOccurrences.size === 0) return;
		const timer = setTimeout(() => setSentOccurrences(NONE), HANDOVER_MS);
		return () => clearTimeout(timer);
	}, [sentOccurrences]);

	useEffect(() => {
		if (!done) return;
		const timer = setTimeout(() => setDone(null), MOMENT_MS);
		return () => clearTimeout(timer);
	}, [done]);

	async function confirm(item: TodayImportantItem, place: ChorePlace): Promise<void> {
		const choreId = item.entityId;
		if (!choreId || !item.expectedNextDueAt || pendingChoreId) return;
		const chore: ChoreOccurrence = {
			id: choreId,
			// Chore rows carry the chore's own title as text.
			title: typeof item.title === 'string' ? item.title : '',
			nextDueAt: item.expectedNextDueAt,
			assignedMemberId: item.expectedAssignedMemberId ?? null,
		};
		const key = completionRequestKey(chore);
		const inDialog = confirmItem?.entityId === choreId;
		clearFailure.current?.();
		setCompleteError(null);
		setPendingChoreId(choreId);
		const outcome = await complete(chore);

		const feedback = choreCompletionFeedback(
			outcome,
			chore,
			(id) => {
				const name = members.find((member) => member.id === id)?.name;
				return name === undefined ? undefined : { name, isSelf: id === identity.memberId };
			},
			wg.timeZone,
			locale,
		);
		const next = outcome.kind === 'completed' && outcome.next;
		const message = render(
			next
				? {
						...feedback.message,
						values: {
							...feedback.message.values,
							date: dayLabel(next.nextDueAt, locale, wg.timeZone),
						},
					}
				: feedback.message,
		);
		const toastText = feedback.toast ? render(feedback.toast) : null;
		const undo = undoAction(outcome, chore, () => {
			setCompleted(key, false);
			setSentOccurrences(NONE);
			setDone(null);
			setSettled({ returnedChoreId: choreId });
			reload();
		});
		const withUndo = undo && { action: undo };
		const waiting = outcome.kind === 'queued';
		const succeeded = feedback.tone === 'success';
		if (waiting && undo) setQueuedUndo({ key, undo });
		if (place === 'stage' && (succeeded || waiting)) {
			setDone({ title: chore.title, message, undo, waiting });
		} else if (succeeded) toast.success(message, withUndo);
		else if (feedback.tone === 'notice') toast.info(message, withUndo);
		else if (feedback.done || !inDialog) clearFailure.current = toast.error(message);
		else {
			setCompleteError(message);
			if (toastText && toastText !== message) clearFailure.current = toast.error(toastText);
		}
		if (feedback.done) setConfirmItem(null);

		if (place === 'row' && succeeded) {
			setCheckedChoreId(choreId);
			await new Promise((resolve) => setTimeout(resolve, CHECK_MS));
			setCheckedChoreId(null);
		}
		setPendingChoreId(null);
		if (waiting) {
			inQueue.current = queuedChoreCompletions(wg.shareCode);
			setQueuedOccurrences(inQueue.current);
		}
		// A queued completion is hidden by the queue itself, for as long as it is in there.
		setCompleted(key, !waiting && ROW_STAYS_GONE.has(outcome.kind));
		if (feedback.done) setSettled({});
		if (feedback.reload) reload();
	}

	return {
		confirmItem,
		done,
		settled,
		pendingChoreId,
		checkedChoreId,
		completeError,
		hiddenOccurrences,
		queuedOccurrences,
		queuedUndo,
		/** The tap on a chore: a late one opens the confirm dialog, any other completes at once. */
		check(item: TodayImportantItem, place: ChorePlace) {
			if (getChoreStatus(item.expectedNextDueAt ?? '', wg.timeZone).action === 'catchUp') {
				setCompleteError(null);
				setConfirmItem(item);
			} else {
				void confirm(item, place);
			}
		},
		cancel() {
			setConfirmItem(null);
		},
		confirm,
	};
}

export type HomeChoreCompletion = ReturnType<typeof useHomeChoreCompletion>;
