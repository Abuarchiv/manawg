import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { apiFetch } from '@/core/infra/api-client';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import type { Chore } from '@/features/chores/components/chore-types';
import { planDivide } from '@/features/chores/starter-plan';
import { useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';

/** Hands out the chores that all lie with one member, one after the other through the edit route. */
export function useChoreDivide(ctx: ChorePageContext) {
	const {
		wg,
		identity,
		activeMembers,
		items,
		absences,
		encodedShareCode,
		toast,
		setActionError,
		setActionNotice,
		updateChores,
		load,
	} = ctx;
	const t = useTranslations('chores');
	const render = useMessage();
	const [busy, setBusy] = useState(false);
	const busyRef = useRef(false);

	const plan = items.some((chore) => isQueuedCreateId(chore.id))
		? null
		: planDivide(
				items,
				activeMembers.map((member) => member.id),
				absences,
				wg.timeZone,
			);
	const holder = activeMembers.find((member) => member.id === plan?.holderId);

	async function submit(): Promise<void> {
		if (busyRef.current || !plan) return;
		busyRef.current = true;
		setBusy(true);
		setActionError(null);
		setActionNotice(null);
		let failed = false;
		// The plan is in the order of the due dates: one push per person, about the first chore.
		const told = new Set<string>();
		for (const { chore, assignedMemberId } of plan.changes) {
			const result = await apiFetch<{ chore: Chore }>(
				`/api/wg/${encodedShareCode}/chores/${encodeURIComponent(chore.id)}`,
				{
					method: 'PATCH',
					memberId: identity.memberId,
					body: JSON.stringify({
						assignedMemberId,
						notify: !told.has(assignedMemberId),
						...(chore.updatedAt && { expectedUpdatedAt: chore.updatedAt }),
					}),
				},
			);
			if (!result.ok) {
				failed = true;
				setActionError(
					render(choreActionErrorMessage({ key: 'chores.errors.divideSubject' }, result)),
				);
				break;
			}
			told.add(assignedMemberId);
			const { updatedAt } = result.data.chore;
			updateChores((current) =>
				current.map((item) =>
					item.id === chore.id
						? { ...item, assignedMemberId, ...(updatedAt && { updatedAt }) }
						: item,
				),
			);
		}
		if (!failed) toast.success(t('divide.done'));
		void load(false);
		busyRef.current = false;
		setBusy(false);
	}

	return {
		holder: holder ? { name: holder.name, isSelf: holder.id === identity.memberId } : null,
		count: items.length,
		submit,
		busy,
	};
}
