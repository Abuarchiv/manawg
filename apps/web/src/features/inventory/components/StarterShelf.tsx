'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { CheckIcon, PlusIcon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/Toast';
import { mutationError } from '@/core/http/error-codes';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import {
	type InventoryItemDto,
	type InventoryMutationItemDto,
	NEW_STOCK,
	normalizeForMatch,
} from '@/features/inventory/inventory';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { SHELF_FIELD, Shelf, ShelfPhotos } from './Shelf';
import { hop } from './shelf-motion';

const BOX = 84;

/** What most flats keep at home, board by board. */
const BOARDS = [
	[
		{ key: 'toiletPaper', unit: 'roll', category: 'bathroom' },
		{ key: 'coffee', unit: 'pack', category: 'kitchen' },
		{ key: 'dishSoap', unit: 'piece', category: 'kitchen' },
	],
	[
		{ key: 'binBags', unit: 'roll', category: 'cleaning' },
		{ key: 'detergent', unit: 'pack', category: 'cleaning' },
		{ key: 'pasta', unit: 'pack', category: 'kitchen' },
	],
] as const;
type Starter = (typeof BOARDS)[number][number];

/** Instead of an empty page: the usual things. One tap creates a supply, its stepper sets the amount. */
export function StarterShelf({
	items,
	shareCode,
	memberId,
	onAdded,
}: {
	items: readonly InventoryItemDto[];
	shareCode: string;
	memberId: string;
	onAdded: (item?: InventoryMutationItemDto) => void;
}) {
	const t = useTranslations('inventory.empty');
	const render = useMessage();
	const toast = useToast();
	const [adding, setAdding] = useState<ReadonlySet<string>>(new Set());
	const requests = useRef(new Map<string, PendingIdempotentRequest>());
	const known = new Set(items.map((item) => normalizeForMatch(item.name)));

	async function add({ key, unit, category }: Starter, place: HTMLElement): Promise<void> {
		const name = t(`starters.${key}`);
		const body = JSON.stringify({ name, unit, category, ...NEW_STOCK });
		const idempotencyKey = resolveIdempotencyKey(requests.current.get(key), body);
		if (!idempotencyKey) {
			toast.error(render({ key: 'inventory.save.keyUnavailable' }));
			return;
		}
		requests.current.set(key, { fingerprint: body, key: idempotencyKey });
		haptic('light');
		setAdding((keys) => new Set([...keys, key]));
		const res = await apiFetch<{ item: InventoryMutationItemDto }>(
			`/api/wg/${encodeURIComponent(shareCode)}/inventory`,
			{ method: 'POST', memberId, headers: { 'Idempotency-Key': idempotencyKey }, body },
		);
		if (res.ok || shouldReleaseIdempotencyKey(res.status, res.error)) requests.current.delete(key);
		if (res.ok) {
			hop(place.querySelector('img'));
			onAdded(res.data.item);
		} else if (res.error === 'inventory_item_duplicate') {
			// A housemate was faster: the reload shows it.
			onAdded();
		} else {
			toast.error(
				render(
					mutationError(
						{ key: 'inventory.save.subject' },
						res.error,
						{},
						{ key: 'inventory.save.fallback' },
					),
				),
			);
		}
		setAdding((keys) => new Set([...keys].filter((other) => other !== key)));
	}

	return (
		<section aria-labelledby="inventory-starters" className="flex flex-col gap-4">
			<div className="flex flex-col gap-1">
				<h2 id="inventory-starters">{t('title')}</h2>
				<p className="text-sm text-pretty text-muted-foreground">{t('description')}</p>
			</div>
			<div className="flex flex-col gap-0.5 [&>ul:first-child>li]:rounded-b-none [&>ul:last-child>li]:rounded-t-none">
				{BOARDS.map((board) => (
					<Shelf key={board[0].key} columns="auto-cols-[minmax(max(6rem,30%),1fr)]">
						{board.map((starter) => {
							const name = t(`starters.${starter.key}`);
							const done = known.has(normalizeForMatch(name));
							const busy = adding.has(starter.key);
							return (
								<li key={starter.key} className={SHELF_FIELD}>
									<button
										type="button"
										aria-disabled={done || busy}
										aria-busy={busy}
										aria-label={t(done ? 'addedAria' : 'addAria', { name })}
										onClick={(event) => {
											if (!done && !busy) void add(starter, event.currentTarget);
										}}
										className="relative flex w-full min-w-0 flex-col rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:[&>:first-child]:transition-transform motion-safe:[&>:first-child]:duration-150 motion-safe:active:[&>:first-child]:scale-[0.94]"
									>
										<ShelfPhotos
											single
											name={name}
											quantity={1}
											threshold={0}
											box={BOX}
											className="origin-bottom"
										/>
										<span
											className={cn(
												'absolute -right-0.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-full ring-3 ring-secondary transition-colors duration-150',
												done ? 'bg-yellow text-on-yellow' : 'bg-primary text-primary-foreground',
											)}
											style={{ top: BOX + 6 }}
										>
											{done ? (
												<CheckIcon
													aria-hidden
													className="size-4 motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200"
													strokeWidth={3}
												/>
											) : (
												<PlusIcon
													aria-hidden
													className={cn('size-4', busy && 'motion-safe:animate-pulse')}
												/>
											)}
										</span>
										<span className="mt-6 text-sm leading-tight font-semibold break-words hyphens-auto max-[350px]:text-xs">
											{name}
										</span>
									</button>
								</li>
							);
						})}
					</Shelf>
				))}
			</div>
		</section>
	);
}
