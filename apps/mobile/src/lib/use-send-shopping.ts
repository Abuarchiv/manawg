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
import { type Flat, useSession } from '~/lib/session';
import { readOutbox, setOutbox, setWaiting, useWaiting } from '~/lib/shopping-outbox';
import { openItem, outcomeOf, tickAfterAdd, type Waiting, waitingId } from '~/lib/shopping-waiting';

type ShoppingData = { items: ShoppingItem[] };

/** How long what could not be sent waits for the next attempt while the app is open. */
const RETRY_MS = 15_000;

/** One at a time, also while the pages of another flat take over. */
let running = false;

/** Sends the changes to the shopping lists of all flats of the account, one after the other. */
export function useSendShopping(): void {
	const { state } = useSession();
	const flats = state.status === 'signedIn' ? state.flats : [];
	const client = useQueryClient();
	const show = useSnackbar();
	const t = useT();
	const shown = useShownText();
	const flatOf = (entry: Waiting) => flats.find((flat) => flat.memberId === entry.memberId);
	/** Changes when there is something new to send. */
	const keys = useWaiting()
		.filter(flatOf)
		.map(({ key }) => key)
		.join();

	async function save(flat: Flat, items: (items: ShoppingItem[]) => ShoppingItem[]) {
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

	async function sendAdd(flat: Flat, entry: Waiting & { kind: 'add' }) {
		const { name, quantity } = entry;
		try {
			const { item } = await api<{ item: ShoppingItem }>(flatPath(flat, 'shopping'), {
				method: 'POST',
				body: { name, quantity },
				memberId: flat.memberId,
				idempotencyKey: entry.key,
			});
			await save(flat, (items) => [...items.filter(({ id }) => id !== item.id), item]);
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
			const same = openItem(items, name);
			await save(flat, () => items);
			settle(entry, same ? tickAfterAdd(entry, same, randomUUID()) : []);
		}
	}

	async function sendTick(flat: Flat, entry: Waiting & { kind: 'tick' }) {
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
		await save(flat, (items) => items.map((other) => (other.id === saved.id ? saved : other)));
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
		if (running) return;
		running = true;
		const tried = new Set<string>();
		const sent = new Set<Flat>();
		try {
			for (;;) {
				const entry = readOutbox().waiting.find((other) => !tried.has(other.key) && flatOf(other));
				const flat = entry && flatOf(entry);
				if (!entry || !flat) break;
				tried.add(entry.key);
				setOutbox({ sending: entry.key });
				try {
					await (entry.kind === 'add' ? sendAdd(flat, entry) : sendTick(flat, entry));
					sent.add(flat);
				} catch (error) {
					const outcome = outcomeOf(error);
					if (outcome === 'refused') {
						refuse(entry, errorCode(error));
						sent.add(flat);
						continue;
					}
					// Without a connection nothing behind it gets through either, in no flat.
					const held = (other: Waiting) =>
						!other.tried && (outcome === 'offline' || other.key === entry.key);
					if (readOutbox().waiting.some(held)) {
						setWaiting((all) =>
							all.map((other) => (held(other) ? { ...other, tried: true } : other)),
						);
					}
					if (outcome === 'offline') break;
				}
			}
		} finally {
			running = false;
			setOutbox({ sending: null });
			// The start page lists open items too.
			for (const flat of sent) {
				void client.invalidateQueries({ queryKey: flatKey(flat, 'shopping') });
				void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
			}
		}
	}

	const latest = useRef(send);
	useEffect(() => {
		latest.current = send;
	});
	const sendLatest = useCallback(() => void latest.current(), []);

	useEffect(() => {
		if (!keys) return;
		sendLatest();
		const timer = setInterval(sendLatest, RETRY_MS);
		const subscription = AppState.addEventListener('change', (status) => {
			if (status === 'active') sendLatest();
		});
		return () => {
			clearInterval(timer);
			subscription.remove();
		};
	}, [keys, sendLatest]);
}
