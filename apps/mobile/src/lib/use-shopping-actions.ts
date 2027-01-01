import { useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import {
	clearBoughtError,
	shoppingActionError,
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
import { readOutbox, setWaiting, useShoppingOutbox } from '~/lib/shopping-outbox';
import {
	isWaitingId,
	openItem,
	targetOf,
	toggleWaiting,
	type Waiting,
	withWaiting,
} from '~/lib/shopping-waiting';
import { hasBlockedText } from '~/lib/text-filter';
import { useIdempotent } from '~/lib/use-idempotent';

type ShoppingData = { items: ShoppingItem[] };

const TICK_MS = 450;

/**
 * Add, check off, change and remove. Adding and ticking only note the change on the phone, where the
 * list shows it at once; `useSendShopping` sends it, now or when there is a connection again.
 */
export function useShoppingActions() {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const show = useSnackbar();
	const t = useT();
	const shown = useShownText();
	const { sending, firstIds } = useShoppingOutbox(flat.memberId);
	/** The item's name as its tile shows it, for the notices about it. */
	const nameOf = (item: ShoppingItem) => shown(item.addedByMemberId, item.name);
	/** Just ticked: these stay in place until their tick has been seen. */
	const [settlingIds, setSettlingIds] = useState<ReadonlySet<string>>(new Set());
	const [clearing, setClearing] = useState(false);
	const key = flatKey(flat, 'shopping');

	const rowKey = (id: string) => firstIds.get(id) ?? id;
	/** The item as the server has it, also when it got there only after the page was drawn. */
	const saved = (id: string) =>
		client
			.getQueryData<ShoppingData>(key)
			?.items.find((item) => item.id === id || readOutbox().firstIds.get(item.id) === id);
	const waitingFor = (id: string) => readOutbox().waiting.find((entry) => targetOf(entry) === id);
	/** Whether an item of this name is still to be bought, apart from the change that asks. */
	const isListed = (name: string, asking?: Waiting) => {
		const items = client.getQueryData<ShoppingData>(key)?.items ?? [];
		const others = readOutbox().waiting.filter(
			(entry) => entry.memberId === flat.memberId && entry !== asking,
		);
		return openItem(withWaiting(items, others), name) !== undefined;
	};
	const tellBusy = (item: ShoppingItem) =>
		t('shopping.toggle.pendingChange', { name: nameOf(item) });
	const isBusy = (item: ShoppingItem) => sending !== null && sending === waitingFor(item.id)?.key;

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
		if (hasBlockedText(input)) {
			show({ text: t('native.textBlocked') });
			return false;
		}
		if (isListed(input.name)) {
			show({ text: t('native.duplicate', { name: input.name }) });
			return false;
		}
		setWaiting((waiting) => [
			...waiting,
			{
				kind: 'add',
				key: randomUUID(),
				memberId: flat.memberId,
				name: input.name,
				quantity: input.quantity,
				createdAt: new Date().toISOString(),
				boughtAt: null,
			},
		]);
		return true;
	}

	function toggle(item: ShoppingItem) {
		const entry = waitingFor(item.id);
		if (entry && readOutbox().sending === entry.key) return;
		const target = saved(item.id) ?? item;
		tapFeedback();
		if (item.boughtAt === null) settle(target.id);
		setWaiting((waiting) =>
			toggleWaiting(waiting, target, {
				key: randomUUID(),
				memberId: flat.memberId,
				now: new Date().toISOString(),
			}),
		);
	}

	async function remove(item: ShoppingItem) {
		const entry = waitingFor(item.id);
		if (entry && readOutbox().sending === entry.key) return show({ text: tellBusy(item) });
		// Sent meanwhile, its tick would only find the item gone.
		if (entry) setWaiting((waiting) => waiting.filter((other) => other !== entry));
		const target = saved(item.id);
		if (!target) return entry && tellRemoved(item);
		await write(async () => {
			await client.cancelQueries({ queryKey: key });
			edit((items) => items.filter((other) => other.id !== target.id));
			try {
				await api(flatPath(flat, `shopping/${target.id}`), {
					method: 'DELETE',
					memberId: flat.memberId,
				});
				tellRemoved(item);
			} catch (error) {
				const code = errorCode(error);
				if (code === 'item_not_found') return;
				edit((items) => [...items, target]);
				if (entry) setWaiting((waiting) => [...waiting, entry]);
				show({ text: t(shoppingActionError(code, nameOf(item), 'removed')) });
			}
		});
	}

	function tellRemoved(item: ShoppingItem) {
		const name = nameOf(item);
		const { quantity } = item;
		show({
			text: t('native.removed', { name }),
			// Undo adds the item in the own name, which would bring a hidden text back.
			...(item.boughtAt || name !== item.name
				? {}
				: { action: { label: t('shell.ui.undo'), onPress: () => void put({ name, quantity }) } }),
		});
	}

	/**
	 * Changes the name and the amount; null when it worked, else what to say about it, with the item
	 * as it is now when somebody else changed it meanwhile.
	 */
	async function change(item: ShoppingItem, fields: Pick<ShoppingItem, 'name' | 'quantity'>) {
		const entry = waitingFor(item.id);
		if (entry?.kind !== 'add') {
			// What the server compares with is what it has, not what waits for it.
			const base = entry?.item ?? (isWaitingId(item.id) ? saved(item.id) : null) ?? item;
			return write(() => sendChange(base, fields));
		}
		if (hasBlockedText(fields)) return { field: 'form' as const, text: t('native.textBlocked') };
		if (readOutbox().sending === entry.key) {
			return { field: 'form' as const, text: tellBusy(item) };
		}
		if (isListed(fields.name, entry)) {
			return { field: 'name' as const, text: t(shoppingDuplicateError(fields.name)) };
		}
		// Under a key of its own, or the server would take it for the first one.
		const changed = { ...entry, ...fields, key: randomUUID(), tried: false };
		setWaiting((waiting) => waiting.map((other) => (other === entry ? changed : other)));
		return null;
	}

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
			const { item: changed } = await idempotent('change', sameBody(body), (idempotencyKey) =>
				api<{ item: ShoppingItem }>(flatPath(flat, `shopping/${item.id}`), {
					method: 'PATCH',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			replace(item.id, changed);
			setWaiting((waiting) =>
				waiting.map((entry) =>
					entry.kind === 'tick' && entry.item.id === item.id ? { ...entry, item: changed } : entry,
				),
			);
			return null;
		} catch (error) {
			const code = errorCode(error);
			const outdated = code === 'shopping_item_changed';
			if (outdated) await client.invalidateQueries({ queryKey: key });
			return {
				field: code === 'shopping_item_duplicate' ? 'name' : 'form',
				text: t(
					writeError(
						code,
						code === 'shopping_item_duplicate'
							? shoppingDuplicateError(fields.name)
							: outdated
								? { key: 'shopping.edit.changed' }
								: code === 'item_not_found'
									? { key: 'shopping.toggle.itemGone' }
									: shoppingActionError(code, item.name, 'changed'),
					),
				),
				...(outdated && {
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

	return { add, toggle, remove, change, clearBought, clearing, isBusy, settlingIds, rowKey };
}
