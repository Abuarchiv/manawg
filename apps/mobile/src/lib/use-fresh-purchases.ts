import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { MS_PER_DAY } from '@/core/utils/time';
import { DESCRIPTION_MAX_LENGTH } from '@/features/expenses/expense-constants';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { useExpenses } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useNow } from '~/lib/use-today';

const WINDOW_MS = MS_PER_DAY / 2;

/**
 * What the member bought in the last hours and has not entered as an expense yet, as on the web:
 * a later purchase of groceries of their own settles it, or the expense they opened from here, whatever
 * they made of its category and payer, or they put it away.
 */
export function useFreshPurchases(bought: ShoppingItem[]) {
	const flat = useFlat();
	const now = useNow();
	const storageKey = `manawg:receipt-prompt:${flat.code}:${flat.memberId}`;
	const openedKey = `manawg:receipt-opened:${flat.code}:${flat.memberId}`;
	/** Purchases up to here were put away; undefined until that is known. */
	const [since, setSince] = useState<string | null>();
	/** When the form was last opened from here, and the words it was filled with. */
	const [opened, setOpened] = useState<{ at: string; description: string } | null>(null);
	useEffect(() => {
		Promise.all([AsyncStorage.getItem(storageKey), AsyncStorage.getItem(openedKey)])
			.catch(() => [null, null])
			.then(([stored = null, note]) => {
				setSince((current) => current ?? stored);
				if (note) setOpened((current) => current ?? JSON.parse(note));
			});
	}, [storageKey, openedKey]);

	const recent = bought.filter(
		({ boughtAt, boughtByMemberId }) =>
			boughtByMemberId === flat.memberId && now - Date.parse(boughtAt ?? '') < WINDOW_MS,
	);
	const expenses = useExpenses(recent.length > 0).data?.expenses;
	const settled = [
		since ?? '',
		...(expenses ?? [])
			.filter(
				({ category, paidByMemberId, description, createdAt }) =>
					(category === 'groceries' && paidByMemberId === flat.memberId) ||
					(description === opened?.description && createdAt >= opened.at),
			)
			.map(({ createdAt }) => createdAt),
	].map((iso) => Date.parse(iso) || 0);
	const cutoff = Math.max(...settled);
	return {
		items:
			since === undefined || !expenses
				? []
				: recent.filter(({ boughtAt }) => Date.parse(boughtAt ?? '') > cutoff),
		onOpen: (words: string) => {
			const note = {
				at: new Date().toISOString(),
				description: words.slice(0, DESCRIPTION_MAX_LENGTH).trim(),
			};
			setOpened(note);
			AsyncStorage.setItem(openedKey, JSON.stringify(note)).catch(() => {});
		},
		dismiss: () => {
			const until = new Date().toISOString();
			setSince(until);
			AsyncStorage.setItem(storageKey, until).catch(() => {});
		},
	};
}
