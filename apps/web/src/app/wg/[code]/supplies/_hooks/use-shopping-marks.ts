import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { refreshCachedFetch, useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { mutationError } from '@/core/http/error-codes';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import {
	type InventoryItemDto,
	isBelowThreshold,
	normalizeForMatch,
	restockAmount,
} from '@/features/inventory/inventory';
import { useQuantityText } from '@/features/inventory/use-quantity-text';
import { useMessage } from '@/shared/i18n/message';

interface ShoppingEntry {
	name: string;
	boughtAt: string | null;
	/** For an entry the server added itself: whoever took the last ones. */
	addedByMemberId: string;
}
/** So long after the purchase nobody has to put it on the list again. */
const BOUGHT_MS = 12 * 60 * 60 * 1000;

interface ShoppingResponse {
	items: ShoppingEntry[];
}

/** Which supplies are on the shopping list, and the one tap that puts one there. */
export function useShoppingMarks(shareCode: string, memberId: string, items: InventoryItemDto[]) {
	const baseUrl = `/api/wg/${encodeURIComponent(shareCode)}`;
	const toast = useToast();
	const render = useMessage();
	const quantityText = useQuantityText();
	const { data, error, refresh, setData } = useCachedFetch<ShoppingResponse>(
		`${baseUrl}/shopping`,
		{ memberId },
	);
	// Kept apart from `listed`: "on the list" is only said once the server has confirmed it.
	const [adding, setAdding] = useState<ReadonlySet<string>>(new Set());
	const requests = useRef(new Map<string, PendingIdempotentRequest>());

	const setOnItsWay = useCallback((names: readonly string[], onItsWay: boolean) => {
		setAdding((all) =>
			onItsWay ? new Set([...all, ...names]) : new Set([...all].filter((n) => !names.includes(n))),
		);
	}, []);

	// The server lists an item itself once its stock reaches the minimum.
	const scarce = items
		.filter(isBelowThreshold)
		.map((item) => normalizeForMatch(item.name))
		.join('\n');
	const hasItems = items.length > 0;
	const seenScarce = useRef<string | null>(null);
	useEffect(() => {
		if (!hasItems) return;
		const before = seenScarce.current;
		seenScarce.current = scarce;
		if (before === null || before === scarce) return;
		const known = before.split('\n');
		const added = scarce.split('\n').filter((name) => !known.includes(name));
		setOnItsWay(added, true);
		void refresh({ afterMutation: true }).finally(() => setOnItsWay(added, false));
	}, [hasItems, scarce, refresh, setOnItsWay]);

	const listed = useMemo(() => {
		// An unreadable list must not block the button: the server answers a duplicate.
		if (!data && !error) return undefined;
		const open = (data?.items ?? []).filter((entry) => entry.boughtAt === null);
		return new Map(open.map((entry) => [normalizeForMatch(entry.name), entry.addedByMemberId]));
	}, [data, error]);

	const bought = useMemo(() => {
		const since = Date.now() - BOUGHT_MS;
		return new Set(
			(data?.items ?? [])
				.filter((entry) => entry.boughtAt !== null && Date.parse(entry.boughtAt) > since)
				.map((entry) => normalizeForMatch(entry.name)),
		);
	}, [data]);

	async function addToList(item: InventoryItemDto): Promise<void> {
		const name = normalizeForMatch(item.name);
		if (adding.has(name)) return;
		const body = JSON.stringify({
			name: item.name,
			quantity: quantityText(restockAmount(item), item.unit),
		});
		const key = resolveIdempotencyKey(requests.current.get(item.id), body);
		if (!key) {
			toast.error(render({ key: 'inventory.toList.keyUnavailable' }));
			return;
		}
		requests.current.set(item.id, { fingerprint: body, key });
		setOnItsWay([name], true);
		const res = await apiFetch<{ item: ShoppingEntry }>(`${baseUrl}/shopping`, {
			method: 'POST',
			memberId,
			headers: { 'Idempotency-Key': key },
			body,
		});
		if (res.ok || shouldReleaseIdempotencyKey(res.status, res.error)) {
			requests.current.delete(item.id);
		}
		if (res.ok) {
			setData((current) => ({ items: [res.data.item, ...(current?.items ?? [])] }));
			// The counter on the list tab reads the dashboard.
			void refreshCachedFetch(`${baseUrl}/dashboard`, { memberId });
		} else if (res.status === 409) {
			await refresh({ afterMutation: true });
		} else {
			toast.error(
				render(
					mutationError(
						{ key: 'inventory.toList.subject', values: { name: item.name } },
						res.error,
						{},
						{ key: 'inventory.toList.failed', values: { name: item.name } },
					),
				),
				{
					action: {
						label: render({ key: 'shell.errorPage.tryAgain' }),
						onAction: () => void addToList(item),
					},
				},
			);
		}
		setOnItsWay([name], false);
	}

	return { listed, bought, adding, addToList };
}
