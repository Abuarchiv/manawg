import { useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import {
	shoppingActionError,
	shoppingAddError,
	shoppingDuplicateError,
} from '@/features/shopping/shopping-errors';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { useShownText } from '~/lib/hidden-members';
import { useT } from '~/lib/i18n';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { readOutbox, setOutbox, setWaiting, useShoppingOutbox } from '~/lib/shopping-outbox';
import { outcomeOf, tickAfterAdd, type Waiting, waitingId } from '~/lib/shopping-waiting';

type ShoppingData = { items: ShoppingItem[] };

/** How long what could not be sent waits for the next attempt while the app is open. */
const RETRY_MS = 15_000;

/** Sends the changes to the shopping list one after the other. Once per open flat. */
export function useSendShopping(): void {
	const flat = useFlat();
	const client = useQueryClient();
	const show = useSnackbar();
	const t = useT();
	const shown = useShownText();
	const { waiting } = useShoppingOutbox(flat.memberId);
	const running = useRef(false);

	async function save(items: (items: ShoppingItem[]) => ShoppingItem[]) {
		const queryKey = flatKey(flat, 'shopping');
		// A list read before this change would take it back.
		await client.cancelQueries({ queryKey });
		client.setQueryData<ShoppingData>(
			queryKey,
			(data) => data && { ...data, items: items(data.items) },
		);
	}

	/** Takes a change that is done off the list, with what has to follow it in its place. */
	const settle = (entry: Waiting, next: Waiting[] = []) =>
		setWaiting((all) => all.flatMap((other) => (other.key === entry.key ? next : [other])));

	async function sendAdd(entry: Waiting & { kind: 'add' }) {
		const { name, quantity } = entry;
		try {
			const { item } = await api<{ item: ShoppingItem }>(flatPath(flat, 'shopping'), {
				method: 'POST',
				body: { name, quantity },
				memberId: flat.memberId,
				idempotencyKey: entry.key,
			});
			await save((items) => [...items.filter(({ id }) => id !== item.id), item]);
			setOutbox({ firstIds: new Map(readOutbox().firstIds).set(item.id, waitingId(entry.key)) });
			settle(entry, tickAfterAdd(entry, item, randomUUID()));
		} catch (error) {
			if (errorCode(error) !== 'shopping_item_duplicate') throw error;
			if (!entry.boughtAt) {
				show({ text: t(shoppingDuplicateError(name)) });
				return settle(entry);
			}
			// A flatmate has put it on the list as well, and it is bought.
			const { items } = await api<ShoppingData>(flatPath(flat, 'shopping'), {
				memberId: flat.memberId,
			});
			const same = items.find(
				(item) => !item.boughtAt && item.name.toLowerCase() === name.toLowerCase(),
			);
			await save(() => items);
			settle(entry, same ? tickAfterAdd(entry, same, randomUUID()) : []);
		}
	}

	async function sendTick(entry: Waiting & { kind: 'tick' }) {
		const { item, boughtAt } = entry;
		const { item: saved } = await api<{ item: ShoppingItem }>(
			flatPath(flat, `shopping/${item.id}`),
			{
				method: 'PATCH',
				body: {
					bought: boughtAt !== null,
					expectedUpdatedAt: item.updatedAt,
					expectedBoughtAt: item.boughtAt,
					...(boughtAt && { boughtAt }),
				},
				memberId: flat.memberId,
				idempotencyKey: entry.key,
			},
		);
		await save((items) => items.map((other) => (other.id === saved.id ? saved : other)));
		settle(entry);
	}

	/** The server has said no: the change goes, and the list shows again what it has. */
	function refuse(entry: Waiting, code: string) {
		settle(entry);
		if (entry.kind === 'add') {
			return show({ text: `${entry.name}: ${t(shoppingAddError(code))}` });
		}
		const name = shown(entry.item.addedByMemberId, entry.item.name);
		show({
			text:
				code === 'shopping_item_changed'
					? t('native.itemChanged', { name })
					: t(
							code === 'item_not_found'
								? { key: 'shopping.toggle.itemGone' }
								: code === 'shopping_item_duplicate'
									? shoppingDuplicateError(name)
									: shoppingActionError(code, name, entry.boughtAt ? 'checked' : 'reopened'),
						),
		});
	}

	async function send() {
		if (running.current) return;
		running.current = true;
		const tried = new Set<string>();
		try {
			for (;;) {
				const entry = readOutbox().waiting.find(
					({ key, memberId }) => memberId === flat.memberId && !tried.has(key),
				);
				if (!entry) break;
				tried.add(entry.key);
				setOutbox({ sending: entry.key });
				try {
					await (entry.kind === 'add' ? sendAdd(entry) : sendTick(entry));
				} catch (error) {
					const outcome = outcomeOf(error);
					if (outcome === 'refused') refuse(entry, errorCode(error));
					else setOutbox({ stuck: true });
					if (outcome === 'offline') return;
				}
			}
			// The start page lists open items too.
			void client.invalidateQueries({ queryKey: flatKey(flat, 'shopping') });
			void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
		} finally {
			running.current = false;
			setOutbox({ sending: null });
		}
	}

	const latest = useRef(send);
	useEffect(() => {
		latest.current = send;
	});
	const sendLatest = useCallback(() => void latest.current(), []);

	useEffect(() => {
		if (waiting.length === 0) return;
		sendLatest();
		const timer = setInterval(sendLatest, RETRY_MS);
		const subscription = AppState.addEventListener('change', (status) => {
			if (status === 'active') sendLatest();
		});
		return () => {
			clearInterval(timer);
			subscription.remove();
		};
	}, [waiting, sendLatest]);
}
