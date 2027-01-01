import { shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { ApiError, isMembershipLost } from '~/lib/api-errors';

/** A change to the shopping list the server has not confirmed yet. */
export type Waiting = {
	/** Idempotency key: a repeat after a lost answer is not stored twice. */
	key: string;
	memberId: string;
	/** It did not get through at least once, so it is told that it waits. */
	tried?: boolean;
} & (
	| {
			kind: 'add';
			name: string;
			quantity: string | null;
			createdAt: string;
			/** Set when it was ticked before it reached the server. */
			boughtAt: string | null;
	  }
	| {
			kind: 'tick';
			/** As the server had it, so it can tell that somebody else changed the item meanwhile. */
			item: ShoppingItem;
			/** Null puts a bought item back on the list. */
			boughtAt: string | null;
	  }
);

const PREFIX = 'waiting:';

/** The id of an item until the server has given it one. */
export const waitingId = (key: string) => PREFIX + key;
export const isWaitingId = (id: string) => id.startsWith(PREFIX);

/** The id of the item a change is about. */
export const targetOf = (entry: Waiting) =>
	entry.kind === 'add' ? waitingId(entry.key) : entry.item.id;

/** The item of this name that is still to be bought; the list has each only once. */
export const openItem = (items: readonly ShoppingItem[], name: string) =>
	items.find((item) => !item.boughtAt && item.name.toLowerCase() === name.toLowerCase());

/** The list as it is once everything that waits has been sent. */
export function withWaiting(items: ShoppingItem[], waiting: readonly Waiting[]): ShoppingItem[] {
	if (waiting.length === 0) return items;
	const byTarget = new Map(waiting.map((entry) => [targetOf(entry), entry]));
	const buyer = (entry: Waiting) => ({
		boughtAt: entry.boughtAt,
		boughtByMemberId: entry.boughtAt ? entry.memberId : null,
	});
	const sent = items.map((item) => {
		const entry = byTarget.get(item.id);
		// Somebody else has done the same meanwhile: it stays theirs, as on the server.
		if (!entry || Boolean(item.boughtAt) === Boolean(entry.boughtAt)) return item;
		return { ...item, ...buyer(entry) };
	});
	return [
		...sent,
		...waiting.flatMap((entry) =>
			// The server may have it already, with its answer still on the way.
			entry.kind === 'add' && (entry.boughtAt || !openItem(sent, entry.name))
				? [
						{
							id: waitingId(entry.key),
							addedByMemberId: entry.memberId,
							name: entry.name,
							quantity: entry.quantity,
							createdAt: entry.createdAt,
							...buyer(entry),
						},
					]
				: [],
		),
	];
}

/**
 * Ticks an item or puts it back, by what the server has of it. A second tap on a change that still
 * waits takes it back; should its lost answer have been a yes, the next look at the list shows that.
 */
export function toggleWaiting(
	waiting: readonly Waiting[],
	item: ShoppingItem,
	{ key, memberId, now }: { key: string; memberId: string; now: string },
): Waiting[] {
	const entry = waiting.find((other) => targetOf(other) === item.id);
	if (entry?.kind === 'add') {
		return waiting.map((other) =>
			other === entry ? { ...entry, boughtAt: entry.boughtAt ? null : now } : other,
		);
	}
	const rest = waiting.filter((other) => other !== entry);
	// Unless the server has got there by itself, and the tap is about that.
	if (entry && Boolean(entry.boughtAt) !== Boolean(item.boughtAt)) return rest;
	return [...rest, { kind: 'tick', key, memberId, item, boughtAt: item.boughtAt ? null : now }];
}

/** An item that was ticked while it waited is on the list now, and its tick still has to follow. */
export function tickAfterAdd(entry: Waiting, item: ShoppingItem, key: string): Waiting[] {
	if (!entry.boughtAt || item.boughtAt) return [];
	return [{ kind: 'tick', key, memberId: entry.memberId, item, boughtAt: entry.boughtAt }];
}

/**
 * What a failed attempt means: `offline` when nothing else gets through either, `later` when only this
 * change has to wait, `refused` when the server has said no and will say so again.
 */
export function outcomeOf(error: unknown): 'offline' | 'later' | 'refused' {
	if (!(error instanceof ApiError)) return 'later';
	const { status, code } = error;
	// The sign-in page of a public Wi-Fi answers as well, but without a code of the server.
	if (status === 0 || status === 429 || code.startsWith('http_')) return 'offline';
	// Signed out, or signed in as somebody else: it waits for its member.
	if (status === 401 || code === 'member_context_changed') return 'offline';
	// The flat may only have a new code, which the next look at the flats brings.
	if (isMembershipLost(code)) return 'later';
	return shouldReleaseIdempotencyKey(status, code) ? 'refused' : 'later';
}
