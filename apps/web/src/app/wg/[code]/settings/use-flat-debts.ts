'use client';

import { useEffect, useState } from 'react';
import type { DashboardData } from '@/composition/dashboard-data';
import { apiFetch } from '@/core/infra/api-client';
import { type SimplifiedDebt, simplifyDebts } from '@/features/expenses/debt-reduction';

/**
 * Who owes whom, worked out the same way as on the money page. Asked for only once something wants
 * to show it. `undefined` while loading, `null` when there was no answer.
 */
export function useFlatDebts(
	shareCode: string,
	memberId: string,
	wanted: boolean,
): SimplifiedDebt[] | null | undefined {
	const [debts, setDebts] = useState<SimplifiedDebt[] | null>();
	useEffect(() => {
		if (!wanted) return;
		let cancelled = false;
		void apiFetch<DashboardData>(`/api/wg/${encodeURIComponent(shareCode)}/dashboard`, {
			memberId,
		}).then((result) => {
			if (cancelled) return;
			setDebts(
				result.ok
					? simplifyDebts(
							result.data.balances.map(({ balanceCents, ...balance }) => ({
								...balance,
								cents: balanceCents,
							})),
						)
					: null,
			);
		});
		return () => {
			cancelled = true;
		};
	}, [shareCode, memberId, wanted]);
	return debts;
}
