'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { SectionHead } from '@/components/wg/SectionHead';
import {
	discardQueuedEntry,
	enqueueOfflineAction,
	updateOfflineQueue,
} from '@/core/offline/offline-client';
import { createQueuedShoppingUpdate, type OfflineAction } from '@/core/offline/offline-queue';
import { neverSent } from '@/core/offline/offline-replay-rules';
import { relativeTimeMessage } from '@/core/utils/time';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import type { KeptList } from '@/features/shopping/kept-list';
import { withQueuedCreateBought } from '@/features/shopping/shopping-toggle';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

/** The queue entry that carries the state of an item: its tick, or the item itself. */
export const entryOf = (item: ShoppingItem, queue: readonly OfflineAction[]) =>
	queue.find(
		({ id, type, payload }) =>
			id === item.id || (type === 'shopping.update' && payload.itemId === item.id),
	);

/** The shopping list this device saw last. A tick waits in the queue like one made in the flat. */
export function KeptShoppingList({
	shareCode,
	kept,
	items,
	queue,
	onFailed,
}: {
	shareCode: string;
	kept: KeptList;
	/** The kept items with the queue laid over them. */
	items: ShoppingItem[];
	queue: OfflineAction[];
	onFailed: () => void;
}) {
	const t = useTranslations('entry.offline');
	const locale = useLocale() as Locale;
	const message = useMessage();
	const [busy, setBusy] = useState(false);
	const target = { shareCode, memberId: kept.memberId };

	async function save(item: ShoppingItem, bought: boolean): Promise<boolean> {
		if (entryOf(item, queue)?.type === 'shopping.create') {
			return updateOfflineQueue((actions) =>
				withQueuedCreateBought(actions, { ...target, itemId: item.id }, bought),
			);
		}
		if (!bought) return (await discardQueuedEntry(shareCode, item.id)) !== 'storage_blocked';
		const update = createQueuedShoppingUpdate({
			wgId: kept.wgId,
			...target,
			itemId: item.id,
			name: item.name,
			bought,
			expectedUpdatedAt: item.updatedAt ?? '',
			expectedBoughtAt: null,
		});
		return (await enqueueOfflineAction(update)) > 0;
	}

	async function toggle(item: ShoppingItem, bought: boolean): Promise<void> {
		if (busy) return;
		setBusy(true);
		const saved = await save(item, bought).catch(() => false);
		setBusy(false);
		if (!saved) onFailed();
	}

	return (
		<section aria-labelledby="kept-list-heading" className="flex flex-col gap-2">
			<div>
				<SectionHead id="kept-list-heading">{t('list')}</SectionHead>
				<p className="text-meta text-muted-foreground">
					{t('listAge', {
						when: message(
							relativeTimeMessage(new Date(kept.savedAt).toISOString(), Date.now(), locale),
						),
					})}
				</p>
			</div>
			<ul aria-labelledby="kept-list-heading" className="flex flex-col">
				{items.map((item) => {
					const entry = entryOf(item, queue);
					return (
						<li key={item.id}>
							<label
								htmlFor={`kept-${item.id}`}
								className="flex min-h-13 items-center gap-3.5 py-1.5"
							>
								<Checkbox
									id={`kept-${item.id}`}
									checked={item.boughtAt !== null}
									// Once it was tried the server may know it already.
									disabled={entry !== undefined && !neverSent(entry)}
									onCheckedChange={(bought) => void toggle(item, bought)}
									aria-label={t('bought', { name: item.name })}
								/>
								<span className="min-w-0 flex-1 text-body font-semibold [overflow-wrap:anywhere]">
									{item.name}
								</span>
								{item.quantity && (
									<span className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
										{item.quantity}
									</span>
								)}
							</label>
						</li>
					);
				})}
			</ul>
		</section>
	);
}
