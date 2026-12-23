'use client';

import { useLocale } from 'next-intl';
import { useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useWg } from '@/components/wg/WgContextProvider';
import {
	type ChoreOccurrence,
	choreCompletionFeedback,
	completionRequestKey,
} from '@/features/chores/chore-completion';
import { getChoreStatus } from '@/features/chores/chore-status';
import { completeTriggerLabel } from '@/features/chores/components/ChoreCompleteDialog';
import { useChoreCompletion } from '@/features/chores/hooks/use-chore-completion';
import type { ChoreOccurrence as CalendarChore } from '@/features/events/calendar-grid';
import type { CheckOff } from '@/features/events/components/CalendarEntryRow';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

/** Outcomes after which the row stays gone: the chore moved on, or a reload will say how. */
const GONE: ReadonlySet<string> = new Set([
	'completed',
	'queued',
	'already_completed',
	'occurrence_changed',
	'not_found',
]);

const toOccurrence = (chore: CalendarChore): ChoreOccurrence => ({
	id: chore.choreId,
	title: chore.title,
	nextDueAt: chore.startsAt,
	assignedMemberId: chore.assignedMemberId ?? null,
});

/**
 * Checks off the viewer's own due chores from the calendar, as on the start page: one tap does it
 * and offers an undo, a late chore asks first. The words are the cleaning plan's.
 */
export function useOwnChoreCompletion(reload: () => void) {
	const { wg, identity, members } = useWg();
	const toast = useToast();
	const render = useMessage();
	const locale = useLocale() as Locale;
	const { complete, undoAction } = useChoreCompletion(wg, identity);
	const [asking, setAsking] = useState<ChoreOccurrence | null>(null);
	const [pendingKey, setPendingKey] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [done, setDone] = useState<ReadonlySet<string>>(() => new Set());

	function mark(key: string, gone: boolean): void {
		setDone((current) => {
			const next = new Set(current);
			if (gone) next.add(key);
			else next.delete(key);
			return next;
		});
	}

	async function confirm(chore: ChoreOccurrence): Promise<void> {
		if (pendingKey) return;
		const key = completionRequestKey(chore);
		const inDialog = asking !== null;
		setError(null);
		setPendingKey(key);
		const outcome = await complete(chore);
		setPendingKey(null);
		mark(key, GONE.has(outcome.kind));
		const feedback = choreCompletionFeedback(
			outcome,
			chore,
			(id) => {
				const name = members.find((member) => member.id === id)?.name;
				return name === undefined ? undefined : { name, isSelf: id === identity.memberId };
			},
			locale,
		);
		const message = render(feedback.message);
		const undo = undoAction(outcome, chore, () => {
			mark(key, false);
			reload();
		});
		if (feedback.tone !== 'error') {
			toast[feedback.tone === 'success' ? 'success' : 'info'](message, undo && { action: undo });
		} else if (inDialog && !feedback.done) setError(message);
		else toast.error(message);
		if (feedback.done) setAsking(null);
		if (feedback.reload) reload();
	}

	return {
		/** The late chore the confirm dialog asks about. */
		asking,
		busy: pendingKey !== null,
		error,
		cancel: () => setAsking(null),
		confirm,
		isDone: (chore: CalendarChore) => done.has(completionRequestKey(toOccurrence(chore))),
		checkOff(calendarChore: CalendarChore): CheckOff | null {
			const chore = toOccurrence(calendarChore);
			const { state, action } = getChoreStatus(chore.nextDueAt);
			if (chore.assignedMemberId !== identity.memberId) return null;
			if (state !== 'due' && state !== 'overdue') return null;
			return {
				label: render(completeTriggerLabel(chore.title, action)),
				busy: pendingKey === completionRequestKey(chore),
				onDone: () => {
					setError(null);
					if (action === 'catchUp') setAsking(chore);
					else void confirm(chore);
				},
			};
		},
	};
}
