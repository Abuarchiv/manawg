import { useState } from 'react';
import type { MessageKey } from '@/shared/i18n/message';
import { ActionRow } from '~/components/action-row';
import { api, errorCode } from '~/lib/api';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import type { Person } from '~/lib/people';
import { flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useAnnounce } from '~/lib/use-announce';

/** Answers of the server that have their own sentence; anything else is worth another tap. */
const REASONS: Record<string, MessageKey> = {
	assignee_opted_out: 'chores.remind.optedOut',
	assignee_no_push: 'chores.remind.noPush',
	assignee_quiet_hours: 'chores.remind.quiet',
	assignee_unavailable: 'chores.remind.unavailable',
	chore_not_overdue: 'chores.remind.stale',
	reminder_rate_limited: 'chores.remind.rateLimited',
};

/** Reminds a flatmate of their late chore: one push, once a day for the whole flat. */
export function RemindRow({ choreId, person }: { choreId: string; person: Person }) {
	const t = useT();
	const flat = useFlat();
	const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'done' | 'blocked'>('idle');
	const [note, setNote] = useState<MessageKey | null>(null);
	// Only the title says so, and the row is no button any more.
	useAnnounce(status === 'sent' || status === 'done' ? t(`chores.remind.${status}`) : null);

	async function send() {
		setStatus('sending');
		setNote(null);
		try {
			const { delivered } = await api<{ delivered: boolean }>(
				flatPath(flat, `chores/${choreId}/remind`),
				{ method: 'POST', memberId: flat.memberId },
			);
			setStatus(delivered ? 'sent' : 'blocked');
			if (delivered) successFeedback();
			else setNote('chores.remind.undelivered');
		} catch (cause) {
			const code = errorCode(cause);
			if (code === 'chore_reminder_cooldown') return setStatus('done');
			const reason = REASONS[code];
			setStatus(reason ? 'blocked' : 'idle');
			setNote(reason ?? 'chores.remind.failed');
			errorFeedback();
		}
	}

	return (
		<ActionRow
			title={t(`chores.remind.${status === 'blocked' ? 'idle' : status}`)}
			detail={note ? t(note, { name: person.name }) : undefined}
			busy={status === 'sending'}
			onPress={status === 'idle' || status === 'sending' ? () => void send() : undefined}
		/>
	);
}
