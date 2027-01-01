import { useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import {
	clearBoughtError,
	shoppingActionError,
	shoppingAddError,
	shoppingDuplicateError,
} from '@/features/shopping/shopping-errors';
import { useSnackbar } from '~/components/snackbar';
import { ApiError, api, errorCode } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { tapFeedback } from '~/lib/haptics';
import { useShownText } from '~/lib/hidden-members';
import { locale, useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

type ShoppingData = { items: ShoppingItem[] };

const TICK_MS = 450;

/** Marks a row the server has not confirmed yet; it cannot be changed until then. */
const PENDING_PREFIX = 'pending:';

export function isPendingItem(item: ShoppingItem): boolean {
	return item.id.startsWith(PENDING_PREFIX);
}

/** Add, check off, change and remove. The list changes at once and falls back when the server refuses. */
export function useShoppingActions() {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const show = useSnackbar();
	const t = useT();
	const shown = useShownText();
	/** The item's name as its tile shows it, for the notices about it. */
	const nameOf = (item: ShoppingItem) => shown(item.addedByMemberId, item.name);
	const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
	/** Just ticked: these stay in place until their tick has been seen. */
	const [settlingIds, setSettlingIds] = useState<ReadonlySet<string>>(new Set());
	/** Server id to the id the row started with, so a saved item keeps its row. */
	const [firstIds, setFirstIds] = useState<ReadonlyMap<string, string>>(new Map());
	const [clearing, setClearing] = useState(false);
	const key = flatKey(flat, 'shopping');

	const edit = (change: (items: ShoppingItem[]) => ShoppingItem[]) =>
		client.setQueryData<ShoppingData>(
			key,
			(data) => data && { ...data, items: change(data.items) },
		);
	const replace = (id: string, next: ShoppingItem) =>
		edit((items) => items.map((item) => (item.id === id ? next : item)));

	/** Writes on their way. A list read before the last of them would not have the others yet. */
	const writes = useRef(0);

	/** Runs a write; the start screen lists open items too, so both are read again after it. */
	async function write<T>(run: () => Promise<T>): Promise<T> {
		writes.current += 1;
		try {
			return await run();
		} finally {
			writes.current -= 1;
			if (writes.current === 0) {
				void client.invalidateQueries({ queryKey: key });
				void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
			}
		}
	}

	async function whileBusy(id: string, run: () => Promise<void>) {
		if (busyIds.has(id)) return;
		setBusyIds((ids) => new Set(ids).add(id));
		try {
			await write(run);
		} finally {
			setBusyIds((ids) => new Set([...ids].filter((busy) => busy !== id)));
		}
	}

	function settle(id: string) {
		setSettlingIds((ids) => new Set(ids).add(id));
		setTimeout(
			() => setSettlingIds((ids) => new Set([...ids].filter((other) => other !== id))),
			TICK_MS,
		);
	}

	/** Returns whether the item is on the list, so the input keeps the text of a failed attempt. */
	const add = (text: string) => put(parseShoppingInput(text, locale));

	async function put(input: Pick<ShoppingItem, 'name' | 'quantity'>): Promise<boolean> {
		if (!input.name) return false;
		const open = client
			.getQueryData<ShoppingData>(key)
			?.items.some(
				(item) => !item.boughtAt && item.name.toLowerCase() === input.name.toLowerCase(),
			);
		if (open) {
			show({ text: t('native.duplicate', { name: input.name }) });
			return false;
		}
		return write(() => send(input));
	}

	async function send(input: Pick<ShoppingItem, 'name' | 'quantity'>): Promise<boolean> {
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
			const { item } = await idempotent('add', sameBody(input), (idempotencyKey) =>
				api<{ item: ShoppingItem }>(flatPath(flat, 'shopping'), {
					method: 'POST',
					body: input,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			setFirstIds((ids) => new Map(ids).set(item.id, pendingId));
			replace(pendingId, item);
			return true;
		} catch (error) {
			edit((items) => items.filter((item) => item.id !== pendingId));
			const code = errorCode(error);
			if (code === 'shopping_item_duplicate') show({ text: t(shoppingDuplicateError(input.name)) });
			// Named, because the field may hold the next item already.
			else show({ text: `${input.name}: ${t(writeError(code, shoppingAddError(code)))}` });
			return false;
		}
	}

	const toggle = (item: ShoppingItem) =>
		whileBusy(item.id, async () => {
			const bought = item.boughtAt === null;
			const now = new Date().toISOString();
			tapFeedback();
			if (bought) settle(item.id);
			await client.cancelQueries({ queryKey: key });
			replace(item.id, {
				...item,
				boughtAt: bought ? now : null,
				boughtByMemberId: bought ? flat.memberId : null,
			});
			const state = { bought, expectedUpdatedAt: item.updatedAt, expectedBoughtAt: item.boughtAt };
			try {
				const { item: saved } = await idempotent(item.id, sameBody(state), (idempotencyKey) =>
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
					text:
						code === 'shopping_item_changed'
							? t('native.itemChanged', { name: nameOf(item) })
							: t(
									code === 'item_not_found'
										? { key: 'shopping.toggle.itemGone' }
										: code === 'shopping_item_duplicate'
											? shoppingDuplicateError(nameOf(item))
											: shoppingActionError(code, nameOf(item), bought ? 'checked' : 'reopened'),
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
				const name = nameOf(item);
				const { quantity } = item;
				show({
					text: t('native.removed', { name }),
					// Undo adds the item in the own name, which would bring a hidden text back.
					...(item.boughtAt || name !== item.name
						? {}
						: {
								action: { label: t('shell.ui.undo'), onPress: () => void put({ name, quantity }) },
							}),
				});
			} catch (error) {
				const code = errorCode(error);
				if (code === 'item_not_found') return;
				edit((items) => [...items, item]);
				show({ text: t(shoppingActionError(code, nameOf(item), 'removed')) });
			}
		});

	/**
	 * Changes the name and the amount; null when it worked, else what to say about it, with the item
	 * as it is now when somebody else changed it meanwhile.
	 */
	const change = (item: ShoppingItem, fields: Pick<ShoppingItem, 'name' | 'quantity'>) =>
		write(() => sendChange(item, fields));

	async function sendChange(
		item: ShoppingItem,
		fields: Pick<ShoppingItem, 'name' | 'quantity'>,
	): Promise<{ field: 'name' | 'form'; text: string; latest?: ShoppingItem | undefined } | null> {
		const body = {
			...fields,
			expectedUpdatedAt: item.updatedAt,
			expectedBoughtAt: item.boughtAt,
		};
		try {
			const { item: saved } = await idempotent('change', sameBody(body), (idempotencyKey) =>
				api<{ item: ShoppingItem }>(flatPath(flat, `shopping/${item.id}`), {
					method: 'PATCH',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			replace(item.id, saved);
			return null;
		} catch (error) {
			const code = errorCode(error);
			const changed = code === 'shopping_item_changed';
			if (changed) await client.invalidateQueries({ queryKey: key });
			return {
				field: code === 'shopping_item_duplicate' ? 'name' : 'form',
				text: t(
					writeError(
						code,
						code === 'shopping_item_duplicate'
							? shoppingDuplicateError(fields.name)
							: changed
								? { key: 'shopping.edit.changed' }
								: code === 'item_not_found'
									? { key: 'shopping.toggle.itemGone' }
									: shoppingActionError(code, item.name, 'changed'),
					),
				),
				...(changed && {
					latest: client.getQueryData<ShoppingData>(key)?.items.find(({ id }) => id === item.id),
				}),
			};
		}
	}

	/** Takes everything that is bought off the list, for the whole flat. */
	async function clearBought() {
		if (clearing) return;
		setClearing(true);
		try {
			await write(async () => {
				await client.cancelQueries({ queryKey: key });
				await api(flatPath(flat, 'shopping'), { method: 'DELETE', memberId: flat.memberId });
				edit((items) => items.filter((item) => item.boughtAt === null));
			});
			show({ text: t('shopping.removal.cleared') });
		} catch (error) {
			const status = error instanceof ApiError ? error.status : 500;
			show({ text: t(clearBoughtError(status, errorCode(error))) });
		} finally {
			setClearing(false);
		}
	}

	const rowKey = (id: string) => firstIds.get(id) ?? id;

	return { add, toggle, remove, change, clearBought, clearing, busyIds, settlingIds, rowKey };
}
