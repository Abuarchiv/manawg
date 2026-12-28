import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { MS_PER_DAY } from '@/core/utils/time';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { useExpenses } from '~/lib/queries';
import { useFlat } from '~/lib/session';

const WINDOW_MS = MS_PER_DAY / 2;

/**
 * What the member bought in the last hours and has not entered as an expense yet, as on the web:
 * a later purchase of groceries of their own settles it, or they put it away.
 */
export function useFreshPurchases(bought: ShoppingItem[]) {
	const flat = useFlat();
	const storageKey = `manawg:receipt-prompt:${flat.code}:${flat.memberId}`;
	/** Purchases up to here were put away; undefined until that is known. */
	const [since, setSince] = useState<string | null>();
	useEffect(() => {
		AsyncStorage.getItem(storageKey)
			.catch(() => null)
			.then((stored) => setSince((current) => current ?? stored));
	}, [storageKey]);

	const recent = bought.filter(
		({ boughtAt, boughtByMemberId }) =>
			boughtByMemberId === flat.memberId && Date.now() - Date.parse(boughtAt ?? '') < WINDOW_MS,
	);
	const expenses = useExpenses(recent.length > 0).data?.expenses;
	const settled = [
		since ?? '',
		...(expenses ?? [])
			.filter(
				({ category, paidByMemberId }) =>
					category === 'groceries' && paidByMemberId === flat.memberId,
			)
			.map(({ createdAt }) => createdAt),
	].map((iso) => Date.parse(iso) || 0);
	const cutoff = Math.max(...settled);
	return {
		items:
			since === undefined || !expenses
				? []
				: recent.filter(({ boughtAt }) => Date.parse(boughtAt ?? '') > cutoff),
		dismiss: () => {
			const now = new Date().toISOString();
			setSince(now);
			AsyncStorage.setItem(storageKey, now).catch(() => {});
		},
	};
}
