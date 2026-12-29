'use client';

import { useLocale } from 'next-intl';
import { useMemo } from 'react';
import type { DashboardData } from '@/composition/dashboard-data';
import { getForYouItems, getNextEvents } from '@/composition/dashboard-insights';
import { completionRequestKey } from '@/features/chores/chore-completion';
import type { EventOccurrence } from '@/features/events/events';
import type { Locale } from '@/shared/i18n/locale';

interface HomeViewInput {
	data: DashboardData | null;
	eventOccurrences: EventOccurrence[];
	agendaNow: number;
	shareCode: string;
	timeZone: string;
	memberId: string;
	/** Chore occurrences completed here, offline or just now; they stay hidden until the server has them. */
	hiddenOccurrences: ReadonlySet<string>;
	/** Those of them that still wait for the connection. */
	queuedOccurrences: ReadonlySet<string>;
}

/** Derives the start page sections from the dashboard read. */
export function useHomeView({
	data,
	eventOccurrences,
	agendaNow,
	shareCode,
	timeZone,
	memberId,
	hiddenOccurrences,
	queuedOccurrences,
}: HomeViewInput) {
	const locale = useLocale() as Locale;
	const dueChores = useMemo(
		() =>
			(data?.dueChores ?? []).filter(
				(chore) => !hiddenOccurrences.has(completionRequestKey(chore)),
			),
		[data?.dueChores, hiddenOccurrences],
	);
	const forYouItems = useMemo(
		() =>
			data
				? getForYouItems({
						shareCode,
						currentMemberId: memberId,
						openShoppingCount: data.openShoppingCount,
						openShoppingTop: data.openShoppingTop,
						dueChores,
						myOpenAnnouncements: data.myOpenAnnouncements,
						dueRecurringExpenses: data.dueRecurringExpenses,
						absentMembers: data.absentMembers,
						balances: data.balances,
						timeZone,
						locale,
					})
				: [],
		[data, dueChores, locale, memberId, shareCode, timeZone],
	);
	const nextEvents = useMemo(
		() => getNextEvents({ shareCode, events: eventOccurrences, now: agendaNow, locale, timeZone }),
		[eventOccurrences, agendaNow, locale, shareCode, timeZone],
	);
	/** The member's own next chore, also when it is days away; the read delivers them by date. */
	const nextOwnChore = dueChores.find((chore) => chore.assignedMemberId === memberId);
	/** The member's own chore that is done and still has to reach the server. */
	const waitingChore = data?.dueChores.find(
		(chore) =>
			chore.assignedMemberId === memberId && queuedOccurrences.has(completionRequestKey(chore)),
	);
	const hasPlan = !data || data.setup.choreCount > 0;
	// A post, like the Wi-Fi password for whoever moves in, is no start yet: the steps stay.
	const isNewWg = Boolean(
		data &&
			!data.setup.hasExpense &&
			!data.setup.hasShoppingItem &&
			data.setup.choreCount === 0 &&
			forYouItems.length === 0,
	);
	return { forYouItems, nextEvents, nextOwnChore, waitingChore, hasPlan, isNewWg };
}
