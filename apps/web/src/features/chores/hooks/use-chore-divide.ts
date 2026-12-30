import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { apiFetch } from '@/core/infra/api-client';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import type { Chore } from '@/features/chores/components/chore-types';
import { planDivide } from '@/features/chores/starter-plan';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import type { ChorePageContext } from './chore-page-context';

type Change = { chore: Chore; assignedMemberId: string };

/** More of them would fill the notice. */
const NAMED_CHORES = 4;

/** Hands out the chores that all lie with one member, one after the other through the edit route. */
export function useChoreDivide(ctx: ChorePageContext) {
	const {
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
	const tShell = useTranslations('shell.ui');
	const locale = useLocale() as Locale;
	const render = useMessage();
	const [busy, setBusy] = useState(false);
	const busyRef = useRef(false);

	const plan = items.some((chore) => isQueuedCreateId(chore.id))
		? null
		: planDivide(
				items,
				activeMembers.map((member) => member.id),
				absences,
			);
	const holder = activeMembers.find((member) => member.id === plan?.holderId);

	/** One chore after the other; answers with the saved ones, null once one of them was refused. */
	async function hand(changes: readonly Change[], undo = false): Promise<Chore[] | null> {
		if (busyRef.current) return null;
		busyRef.current = true;
		setBusy(true);
		setActionError(null);
		setActionNotice(null);
		const saved: Chore[] = [];
		// The plan is in the order of the due dates: one push per person, about the first chore.
		const told = new Set<string>();
		for (const { chore, assignedMemberId } of changes) {
			const result = await apiFetch<{ chore: Chore }>(
				`/api/wg/${encodedShareCode}/chores/${encodeURIComponent(chore.id)}`,
				{
					method: 'PATCH',
					memberId: identity.memberId,
					body: JSON.stringify({
						assignedMemberId,
						notify: !undo && !told.has(assignedMemberId),
						...(chore.updatedAt && { expectedUpdatedAt: chore.updatedAt }),
					}),
				},
			);
			if (!result.ok) {
				const key = undo ? 'chores.errors.editSubject' : 'chores.errors.divideSubject';
				setActionError(render(choreActionErrorMessage({ key }, result)));
				break;
			}
			told.add(assignedMemberId);
			const { updatedAt } = result.data.chore;
			saved.push({ ...chore, assignedMemberId, ...(updatedAt && { updatedAt }) });
			updateChores((current) =>
				current.map((item) =>
					item.id === chore.id
						? { ...item, assignedMemberId, ...(updatedAt && { updatedAt }) }
						: item,
				),
			);
		}
		void load(false);
		busyRef.current = false;
		setBusy(false);
		return saved.length === changes.length ? saved : null;
	}

	/** Who has what now: the chores by name, or only how many once that would fill the notice. */
	function handedOut(saved: readonly Chore[]): string {
		return activeMembers
			.flatMap(({ id, name }) => {
				const titles = saved.filter((chore) => chore.assignedMemberId === id).map((c) => c.title);
				if (titles.length === 0) return [];
				const who = id === identity.memberId ? t('row.you') : name;
				return saved.length > NAMED_CHORES
					? `${who} ${titles.length}`
					: `${who}: ${listFormat(locale).format(titles)}`;
			})
			.join(saved.length > NAMED_CHORES ? ', ' : '; ');
	}

	async function submit(): Promise<void> {
		if (!plan) return;
		const { holderId, changes } = plan;
		const saved = await hand(changes);
		if (!saved) return;
		toast.success(t('divide.done', { changes: handedOut(saved) }), {
			action: {
				label: tShell('undo'),
				onAction: () =>
					void hand(
						saved.map((chore) => ({ chore, assignedMemberId: holderId })),
						true,
					),
			},
		});
	}

	return {
		holder: holder ? { name: holder.name, isSelf: holder.id === identity.memberId } : null,
		count: items.length,
		submit,
		busy,
	};
}
