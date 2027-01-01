'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { BellIcon, CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { useWg } from '@/components/wg/WgContextProvider';
import { apiFetch } from '@/core/infra/api-client';
import { leaveLineForChat } from '@/core/offline/chat-handoff';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { getChoreStatus } from '@/features/chores/chore-status';
import type { PlanChore } from '@/features/chores/components/chore-types';

/** Server answers that have their own sentence; anything else is a plain failure. */
const REASONS = {
	assignee_opted_out: 'optedOut',
	assignee_no_push: 'noPush',
	assignee_quiet_hours: 'quiet',
	assignee_unavailable: 'unavailable',
	chore_not_overdue: 'stale',
	reminder_rate_limited: 'rateLimited',
} as const;

type Note = (typeof REASONS)[keyof typeof REASONS] | 'undelivered' | 'failed';

/** No push reaches this flatmate, now or later: the chat still does. */
const UNREACHABLE: ReadonlySet<Note | null> = new Set(['optedOut', 'noPush', 'undelivered']);

/** The link takes the place of the pressed button, and its focus. */
const takeFocus = (link: HTMLElement | null): void => link?.focus({ preventScroll: true });

/** "Erinnern" on a flatmate's overdue chore: one push, once a day for the whole flat. */
export function ChoreRemindButton({
	chore,
	name,
	className,
}: {
	chore: PlanChore;
	name: string;
	className?: string;
}) {
	const { wg, members, identity } = useWg();
	const t = useTranslations('chores.remind');
	const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'done' | 'blocked'>('idle');
	const [note, setNote] = useState<Note | null>(null);
	const sendingRef = useRef(false);

	const assignee = members.find((member) => member.id === chore.assignedMemberId);
	if (
		!assignee?.active ||
		assignee.id === identity.memberId ||
		chore.assigneeAbsent ||
		isQueuedCreateId(chore.id) ||
		getChoreStatus(chore.nextDueAt, wg.timeZone).state !== 'overdue'
	) {
		return null;
	}

	async function send(): Promise<void> {
		if (sendingRef.current) return;
		sendingRef.current = true;
		setStatus('sending');
		setNote(null);
		const result = await apiFetch<{ delivered: boolean }>(
			`/api/wg/${encodeURIComponent(wg.shareCode)}/chores/${encodeURIComponent(chore.id)}/remind`,
			{ method: 'POST', memberId: identity.memberId },
		);
		sendingRef.current = false;
		if (result.ok) {
			setStatus(result.data.delivered ? 'sent' : 'blocked');
			if (!result.data.delivered) setNote('undelivered');
		} else if (result.error === 'chore_reminder_cooldown') {
			setStatus('done');
		} else {
			const reason = REASONS[result.error as keyof typeof REASONS];
			// Only a failure without a reason is worth another tap.
			setStatus(reason ? 'blocked' : 'idle');
			setNote(reason ?? 'failed');
		}
	}

	return (
		<>
			{UNREACHABLE.has(note) ? (
				<Button
					ref={takeFocus}
					variant="secondary"
					className={className}
					nativeButton={false}
					render={<Link href={`/wg/${encodeURIComponent(wg.shareCode)}/chat`} />}
					onClick={() =>
						leaveLineForChat(wg.shareCode, identity.memberId, t('askDraft', { title: chore.title }))
					}
				>
					{t('ask')}
				</Button>
			) : (
				<Button
					type="button"
					variant="secondary"
					className={className}
					disabled={status !== 'idle'}
					onClick={() => void send()}
				>
					{status === 'sending' ? (
						<Spinner data-icon="inline-start" aria-hidden />
					) : status === 'sent' ? (
						<CheckIcon data-icon="inline-start" aria-hidden />
					) : (
						<BellIcon data-icon="inline-start" aria-hidden />
					)}
					{t(status === 'blocked' ? 'idle' : status)}
				</Button>
			)}
			<p
				role="status"
				className="order-last w-full text-center text-meta text-muted-foreground empty:hidden"
			>
				{note && t(note, { name })}
			</p>
		</>
	);
}
