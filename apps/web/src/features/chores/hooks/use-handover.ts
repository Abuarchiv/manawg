import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/core/infra/api-client';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import type { AbsenceInput } from '@/features/chores/absence';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import { planHandover } from '@/features/chores/handover';
import { useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';

interface Offer {
	absenceId: string;
	rows: Array<{
		choreId: string;
		title: string;
		nextDueAt: string;
		toMemberId: string;
		name: string;
	}>;
}

/** The question after saving an absence: who takes the chores that fall into it. */
export function useHandover(ctx: ChorePageContext) {
	const { wg, identity, activeMembers, items, absences, encodedShareCode, load } = ctx;
	const toast = useToast();
	const t = useTranslations('chores.handover');
	const render = useMessage();
	const [offer, setOffer] = useState<Offer | null>(null);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const busyRef = useRef(false);

	/** True when there is something to ask; only the own absence can give chores away. */
	function ask(absence: AbsenceInput): boolean {
		if (absence.memberId !== identity.memberId) return false;
		const plan = planHandover({
			chores: items.filter((chore) => !isQueuedCreateId(chore.id)),
			memberId: identity.memberId,
			period: absence,
			members: activeMembers.map(({ id, name }) => ({ id, name })),
			absences: [...absences, absence],
			zone: wg.timeZone,
		});
		if (plan.length === 0) return false;
		setError(null);
		setOffer({
			absenceId: absence.id,
			rows: plan.map(({ chore, toMemberId }) => ({
				choreId: chore.id,
				title: chore.title,
				nextDueAt: chore.nextDueAt,
				toMemberId,
				name: activeMembers.find((member) => member.id === toMemberId)?.name ?? '',
			})),
		});
		return true;
	}

	async function confirm(): Promise<void> {
		if (busyRef.current || !offer) return;
		busyRef.current = true;
		setBusy(true);
		setError(null);
		const result = await apiFetch<{ handedOver: string[]; skipped: string[] }>(
			`/api/wg/${encodedShareCode}/absences/${encodeURIComponent(offer.absenceId)}/handover`,
			{
				method: 'POST',
				memberId: identity.memberId,
				body: JSON.stringify({
					handovers: offer.rows.map(({ choreId, toMemberId }) => ({ choreId, toMemberId })),
				}),
			},
		);
		busyRef.current = false;
		setBusy(false);
		if (!result.ok) {
			setError(render(choreActionErrorMessage({ key: 'chores.errors.handoverSubject' }, result)));
			return;
		}
		const { handedOver, skipped } = result.data;
		if (skipped.length > 0) toast.error(t('skipped', { count: skipped.length }));
		else toast.success(t('done', { count: handedOver.length }));
		setOffer(null);
		void load(false);
	}

	return { offer, busy, error, ask, confirm, dismiss: () => setOffer(null) };
}
