import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '@/core/infra/api-client';
import { expensePrefillHref } from '@/features/shopping/shopping-view';
import type { ShoppingItem } from './shopping-types';

const WINDOW_MS = 12 * 60 * 60 * 1000;
const ISO_LENGTH = new Date(0).toISOString().length;

export interface FreshPurchases {
	items: ShoppingItem[];
	/** Expense form with these items filled in. */
	href: string;
	/** The member goes to that form. */
	onOpen: () => void;
	dismiss: () => void;
}

/** The part of an expense that tells whether it is the one for these purchases. */
interface SavedExpense {
	createdAt: string;
	description: string;
	category: string;
	paidByMemberId: string;
}

function read(key: string): string | null {
	try {
		return window.localStorage.getItem(key);
	} catch {
		// Without storage, only the last few hours limit the list.
		return null;
	}
}

function write(key: string, value: string): void {
	try {
		window.localStorage.setItem(key, value);
	} catch {
		// Then it counts for this visit only.
	}
}

/**
 * What this member bought in the last hours and has not yet turned into an expense, newest first.
 * Opening the expense form is no expense yet: the purchases are done with once the server has one,
 * or when the member puts them away.
 */
export function useFreshPurchases({
	doneItems,
	memberId,
	shareCode,
}: {
	doneItems: ShoppingItem[];
	memberId: string;
	shareCode: string;
}): FreshPurchases {
	const t = useTranslations('shopping.receipt');
	/** Purchases up to here are done with; undefined until that is known. */
	const [since, setSince] = useState<string | null>();
	const settledKey = `manawg:receipt-prompt:${shareCode}:${memberId}`;
	const openedKey = `manawg:receipt-opened:${shareCode}:${memberId}`;
	const settle = useCallback(
		(until: string) => {
			setSince(until);
			write(settledKey, until);
		},
		[settledKey],
	);

	const newest = doneItems.reduce(
		(latest, { boughtAt, boughtByMemberId }) =>
			boughtByMemberId === memberId && boughtAt && boughtAt > latest ? boughtAt : latest,
		'',
	);
	// Once per visit is enough: an expense is entered on another page.
	const [bought, setBought] = useState(newest);
	if (!bought && newest) setBought(newest);
	useEffect(() => {
		const settled = read(settledKey);
		const note = read(openedKey) ?? '';
		// An expense may also be entered on the money page, without this offer.
		const opened = note.slice(0, ISO_LENGTH);
		const last = [opened, bought].sort().at(-1);
		if (!last || (settled && settled >= last) || Date.parse(last) < Date.now() - WINDOW_MS) {
			setSince(settled);
			return;
		}
		const description = note.slice(ISO_LENGTH);
		let current = true;
		void apiFetch<{ expenses: SavedExpense[] }>(
			`/api/wg/${encodeURIComponent(shareCode)}/expenses`,
			{ memberId },
		).then((res) => {
			if (!current) return;
			const saved = res.ok
				? res.data.expenses
						.filter(
							(expense) =>
								expense.createdAt > (settled ?? '') &&
								((opened && expense.createdAt >= opened && expense.description === description) ||
									(expense.category === 'groceries' && expense.paidByMemberId === memberId)),
						)
						.map((expense) => expense.createdAt)
						.sort()
						.at(-1)
				: undefined;
			if (saved) settle(saved);
			else setSince(settled);
		});
		return () => {
			current = false;
		};
	}, [bought, memberId, openedKey, settle, settledKey, shareCode]);

	const cutoff = Math.max(Date.now() - WINDOW_MS, since ? Date.parse(since) || 0 : 0);
	const items =
		since === undefined
			? []
			: doneItems.filter(
					(item) =>
						item.boughtByMemberId === memberId &&
						item.boughtAt !== null &&
						Date.parse(item.boughtAt) > cutoff,
				);
	const desc = t('description', {
		names: items
			.slice(0, 5)
			.map((item) => item.name)
			.join(', '),
	});
	return {
		items,
		href: expensePrefillHref(shareCode, { new: '1', category: 'groceries', desc }),
		onOpen: () => write(openedKey, new Date().toISOString() + desc),
		dismiss: () => settle(new Date().toISOString()),
	};
}
