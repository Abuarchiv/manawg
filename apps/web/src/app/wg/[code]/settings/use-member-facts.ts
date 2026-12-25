'use client';

import { useEffect, useState } from 'react';
import type { DashboardData } from '@/composition/dashboard-data';
import { type Story, tellActivity } from '@/composition/stories';
import { apiFetch } from '@/core/infra/api-client';
import { type SimplifiedDebt, simplifyDebts } from '@/features/expenses/debt-reduction';

interface MemberFacts {
	/** Who owes whom, worked out the same way as on the money page. */
	debts: SimplifiedDebt[];
	/** What everyone did last, newest first. */
	stories: Story[];
}

/**
 * What the flat knows about its members. Asked for only once something wants to show it.
 * `undefined` while loading, `null` when there was no answer.
 */
export function useMemberFacts(
	shareCode: string,
	memberId: string,
	wanted: boolean,
): MemberFacts | null | undefined {
	const [facts, setFacts] = useState<MemberFacts | null>();
	useEffect(() => {
		if (!wanted) return;
		let cancelled = false;
		void apiFetch<DashboardData>(`/api/wg/${encodeURIComponent(shareCode)}/dashboard`, {
			memberId,
		}).then((result) => {
			if (cancelled) return;
			setFacts(
				result.ok
					? {
							debts: simplifyDebts(
								result.data.balances.map(({ balanceCents, ...balance }) => ({
									...balance,
									cents: balanceCents,
								})),
							),
							stories: tellActivity(result.data.activity),
						}
					: null,
			);
		});
		return () => {
			cancelled = true;
		};
	}, [shareCode, memberId, wanted]);
	return facts;
}
