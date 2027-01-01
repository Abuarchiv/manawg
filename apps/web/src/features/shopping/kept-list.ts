import { belongsToAccount, getLocalAccount } from '@/core/auth/local-account';
import { safeLocalStorage } from '@/core/utils/browser';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';

/**
 * The open items as this device last saw them, for the offline page: in a shop without reception
 * the app may have to start anew. Signing out removes it with everything else under `manawg:`.
 */
export interface KeptList {
	wgId: string;
	memberId: string;
	authUserId: string;
	savedAt: number;
	items: ShoppingItem[];
}

const keyOf = (shareCode: string) => `manawg:shopping-list:${shareCode}`;

const isItem = (value: unknown): value is ShoppingItem =>
	typeof value === 'object' &&
	value !== null &&
	typeof Reflect.get(value, 'id') === 'string' &&
	typeof Reflect.get(value, 'name') === 'string' &&
	typeof Reflect.get(value, 'updatedAt') === 'string';

/** `items` as the server answered them; what still waits in the queue is laid over on reading. */
export function keepList(
	wg: { id: string; shareCode: string },
	memberId: string,
	items: readonly ShoppingItem[],
	now = Date.now(),
): void {
	const authUserId = getLocalAccount();
	if (!authUserId) return;
	const open = items.filter((item) => item.boughtAt === null);
	const kept: KeptList = { wgId: wg.id, memberId, authUserId, savedAt: now, items: open };
	try {
		safeLocalStorage()?.setItem(keyOf(wg.shareCode), JSON.stringify(kept));
	} catch {
		// Full or blocked storage: the list is a convenience.
	}
}

/** Null without a list, and for one that another account on this device left behind. */
export function readKeptList(shareCode: string): KeptList | null {
	try {
		const kept = JSON.parse(safeLocalStorage()?.getItem(keyOf(shareCode)) ?? 'null');
		if (!kept || !belongsToAccount(kept.authUserId ?? '', getLocalAccount())) return null;
		if (typeof kept.wgId !== 'string' || typeof kept.memberId !== 'string') return null;
		if (!Number.isFinite(kept.savedAt) || !Array.isArray(kept.items)) return null;
		return { ...kept, items: kept.items.filter(isItem) };
	} catch {
		return null;
	}
}
