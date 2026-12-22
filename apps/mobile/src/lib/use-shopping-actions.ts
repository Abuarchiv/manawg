import { useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import {
	shoppingActionError,
	shoppingAddError,
	shoppingDuplicateError,
} from '@/features/shopping/shopping-errors';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

type ShoppingData = { items: ShoppingItem[] };

/** Marks a row the server has not confirmed yet; it cannot be changed until then. */
const PENDING_PREFIX = 'pending:';

export function isPendingItem(item: ShoppingItem): boolean {
	return item.id.startsWith(PENDING_PREFIX);
}

/** Add, check off and remove. The list changes at once and falls back when the server refuses. */
export function useShoppingActions() {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const show = useSnackbar();
	const t = useT();
	const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
	const key = flatKey(flat, 'shopping');

	const edit = (change: (items: ShoppingItem[]) => ShoppingItem[]) =>
		client.setQueryData<ShoppingData>(
			key,
			(data) => data && { ...data, items: change(data.items) },
		);
	const replace = (id: string, next: ShoppingItem) =>
		edit((items) => items.map((item) => (item.id === id ? next : item)));

	/** The start screen lists open items too, so both are read again after a change. */
	const reload = () => {
		void client.invalidateQueries({ queryKey: key });
		void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
	};

	async function whileBusy(id: string, run: () => Promise<void>) {
		if (busyIds.has(id)) return;
		setBusyIds((ids) => new Set(ids).add(id));
		try {
			await run();
		} finally {
			setBusyIds((ids) => new Set([...ids].filter((busy) => busy !== id)));
			reload();
		}
	}

	/** Returns whether the item is on the list, so the input keeps the text of a failed attempt. */
	async function add(text: string): Promise<boolean> {
		const input = parseShoppingInput(text);
		if (!input.name) return false;
		const open = client
			.getQueryData<ShoppingData>(key)
			?.items.some(
				(item) => !item.boughtAt && item.name.toLowerCase() === input.name.toLowerCase(),
			);
		if (open) {
			show({ text: t(shoppingDuplicateError(input.name)) });
			return false;
		}
		const pendingId = PENDING_PREFIX + randomUUID();
		await client.cancelQueries({ queryKey: key });
		edit((items) => [
			...items,
			{
				...input,
				id: pendingId,
				addedByMemberId: flat.memberId,
				boughtAt: null,
				boughtByMemberId: null,
				createdAt: new Date().toISOString(),
			},
		]);
		try {
			const { item } = await idempotent('add', JSON.stringify(input), (idempotencyKey) =>
				api<{ item: ShoppingItem }>(flatPath(flat, 'shopping'), {
					method: 'POST',
					body: input,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			replace(pendingId, item);
			return true;
		} catch (error) {
			edit((items) => items.filter((item) => item.id !== pendingId));
			const code = errorCode(error);
			show({
				text: t(
					code === 'shopping_item_duplicate'
						? shoppingDuplicateError(input.name)
						: shoppingAddError(code),
				),
			});
			return false;
		} finally {
			reload();
		}
	}

	const toggle = (item: ShoppingItem) =>
		whileBusy(item.id, async () => {
			const bought = item.boughtAt === null;
			const now = new Date().toISOString();
			void Haptics.selectionAsync().catch(() => {});
			await client.cancelQueries({ queryKey: key });
			replace(item.id, {
				...item,
				boughtAt: bought ? now : null,
				boughtByMemberId: bought ? flat.memberId : null,
			});
			const state = { bought, expectedUpdatedAt: item.updatedAt, expectedBoughtAt: item.boughtAt };
			try {
				const { item: saved } = await idempotent(item.id, JSON.stringify(state), (idempotencyKey) =>
					api<{ item: ShoppingItem }>(flatPath(flat, `shopping/${item.id}`), {
						method: 'PATCH',
						body: bought ? { ...state, boughtAt: now } : state,
						memberId: flat.memberId,
						idempotencyKey,
					}),
				);
				replace(item.id, saved);
			} catch (error) {
				replace(item.id, item);
				const code = errorCode(error);
				show({
					text: t(
						code === 'shopping_item_changed'
							? { key: 'shopping.toggle.statusChanged' }
							: code === 'item_not_found'
								? { key: 'shopping.toggle.itemGone' }
								: shoppingActionError(code, item.name, bought ? 'checked' : 'reopened'),
					),
				});
			}
		});

	const remove = (item: ShoppingItem) =>
		whileBusy(item.id, async () => {
			await client.cancelQueries({ queryKey: key });
			edit((items) => items.filter((other) => other.id !== item.id));
			try {
				await api(flatPath(flat, `shopping/${item.id}`), {
					method: 'DELETE',
					memberId: flat.memberId,
				});
			} catch (error) {
				const code = errorCode(error);
				if (code === 'item_not_found') return;
				edit((items) => [...items, item]);
				show({ text: t(shoppingActionError(code, item.name, 'removed')) });
			}
		});

	return { add, toggle, remove, busyIds };
}
