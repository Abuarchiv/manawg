import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { createIdempotencyKey } from '@/core/http/idempotency-key';
import { choreCreateErrorMessage } from '@/features/chores/chore-errors';
import { STARTER_CHORES } from '@/features/chores/components/constants';
import { planStarterChores } from '@/features/chores/starter-plan';
import { useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';
import { createChore, type NewChore } from './create-chore';

/**
 * The ticked chores of the empty plan, created one after the other. What fails stays ticked and
 * is sent again unchanged with the same idempotency key.
 */
export function useChoreStarter(ctx: ChorePageContext) {
	const { wg, identity, activeMembers, absences, toast, setActionError, setActionNotice, load } =
		ctx;
	const t = useTranslations('chores');
	const render = useMessage();
	const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set());
	const [created, setCreated] = useState<ReadonlySet<string>>(new Set());
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const busyRef = useRef(false);
	const requestsRef = useRef(new Map<string, { chore: NewChore; idempotencyKey: string }>());

	const open = STARTER_CHORES.filter((template) => !created.has(template.title.key));
	const picked = open.filter((template) => ticked.has(template.title.key));

	function toggle(key: string): void {
		setTicked((current) => {
			const next = new Set(current);
			if (!next.delete(key)) next.add(key);
			return next;
		});
	}

	async function submit(): Promise<void> {
		if (busyRef.current || picked.length === 0) return;
		busyRef.current = true;
		setBusy(true);
		setError(null);
		setActionError(null);
		setActionNotice(null);
		// The person creating the plan comes first, so their turn is today.
		const memberIds = activeMembers.map((member) => member.id);
		const own = Math.max(memberIds.indexOf(identity.memberId), 0);
		const plan = planStarterChores({
			count: picked.length,
			created: created.size,
			memberIds: [...memberIds.slice(own), ...memberIds.slice(0, own)],
			absences,
			zone: wg.timeZone,
		});
		let done = 0;
		let queued = false;
		let warned = false;
		let failure: string | null = null;
		for (const [index, template] of picked.entries()) {
			const key = template.title.key;
			let request = requestsRef.current.get(key);
			if (!request) {
				const idempotencyKey = createIdempotencyKey();
				const slot = plan[index];
				if (!idempotencyKey || !slot) {
					failure = t('create.keyUnavailable');
					break;
				}
				request = {
					idempotencyKey,
					chore: {
						title: render(template.title),
						intervalDays: template.intervalDays,
						recurrenceType: template.recurrenceType,
						scheduleMode: 'floating',
						effort: 1,
						notes: '',
						...slot,
					},
				};
				requestsRef.current.set(key, request);
			}
			const result = await createChore(ctx, request.chore, request.idempotencyKey);
			if (result.kind === 'failed' || result.kind === 'queueBlocked') {
				if (result.release) requestsRef.current.delete(key);
				failure =
					result.kind === 'failed'
						? render(choreCreateErrorMessage(result.error))
						: t('empty.offlineBlocked');
				break;
			}
			requestsRef.current.delete(key);
			done += 1;
			queued ||= result.kind === 'queued';
			warned ||= result.kind === 'saved' && result.warning !== null;
			setCreated((current) => new Set(current).add(key));
		}
		if (failure) {
			setError(
				done ? t('empty.partial', { done, total: picked.length, reason: failure }) : failure,
			);
		} else {
			setTicked(new Set());
			setCreated(new Set());
		}
		if (queued) setActionNotice(t('offline.saved'));
		else if (warned) setActionNotice(t('create.deliveryFailed'));
		else if (done && !failure) toast.success(t('empty.created', { count: done }));
		if (done) void load(false);
		busyRef.current = false;
		setBusy(false);
	}

	return {
		open,
		ticked,
		count: picked.length,
		toggle,
		submit,
		busy,
		error,
		/** The list stays up although the plan already holds the first chores. */
		active: busy || error !== null,
	};
}

export type ChoreStarter = ReturnType<typeof useChoreStarter>;
