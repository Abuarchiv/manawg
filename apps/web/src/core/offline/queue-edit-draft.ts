import { formatAmountInput } from '@/core/utils/amount';
import { toDayKey } from '@/core/utils/flat-day';
import { isoToInputDate } from '@/core/utils/local-date';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import { DEFAULT_LOCALE, type Locale } from '@/shared/i18n/locale';
import type { DraftModule } from './drafts';
import type { OfflineAction, OfflineActionType } from './offline-queue';

interface QueueEditDraft {
	module: DraftModule;
	draft: Record<string, unknown> & { queueEditId: string; queueEditType: OfflineActionType };
}

/**
 * The weight strings of a queued template saved as a split by shares (the form keeps weights in
 * its per-member map); null unless every split carries an integer weight.
 */
function queuedShareWeights(rawSplits: unknown): Record<string, string> | null {
	if (!Array.isArray(rawSplits) || rawSplits.length === 0) return null;
	const weights: Record<string, string> = {};
	for (const split of rawSplits) {
		if (!split || typeof split !== 'object') return null;
		const debtorMemberId = Reflect.get(split, 'debtorMemberId');
		const shares = Reflect.get(split, 'shares');
		if (typeof debtorMemberId !== 'string' || !Number.isInteger(shares)) return null;
		weights[debtorMemberId] = String(shares);
	}
	return weights;
}

export function buildQueueEditDraft(
	action: OfflineAction,
	timeZone: string,
	locale: Locale = DEFAULT_LOCALE,
): QueueEditDraft | null {
	const rawSplits = action.payload.splits;
	const currency =
		typeof action.payload.currency === 'string' ? action.payload.currency : DEFAULT_CURRENCY;
	const manualSplits = Array.isArray(rawSplits)
		? Object.fromEntries(
				rawSplits
					.map((split) => {
						if (!split || typeof split !== 'object') return null;
						const debtorMemberId = Reflect.get(split, 'debtorMemberId');
						const amountCents = Reflect.get(split, 'amountCents');
						if (typeof debtorMemberId !== 'string' || typeof amountCents !== 'number') return null;
						return [debtorMemberId, formatAmountInput(amountCents, currency, locale)];
					})
					.filter((split): split is [string, string] => Boolean(split)),
			)
		: null;

	const shareWeights = action.type === 'recurring.create' ? queuedShareWeights(rawSplits) : null;

	switch (action.type) {
		case 'shopping.create':
			return {
				module: 'shopping',
				draft: {
					queueEditId: action.id,
					queueEditType: action.type,
					name: String(action.payload.name ?? ''),
					quantity: typeof action.payload.quantity === 'string' ? action.payload.quantity : '',
				},
			};
		// Queued updates have no owning edit form: the shopping and expense forms
		// only create, so editing one there would turn the update into a new
		// item and drop the original. They can only be synced or discarded.
		case 'shopping.update':
		case 'expense.update':
			return null;
		case 'recurring.advance':
			return null;
		case 'announcement.create':
			return {
				module: 'announcement',
				draft: {
					queueEditId: action.id,
					queueEditType: action.type,
					content: String(action.payload.content ?? ''),
					kind: String(action.payload.kind ?? 'info'),
					...(action.payload.pinned === true ? { pinned: true } : {}),
					imageUrl: typeof action.payload.imageUrl === 'string' ? action.payload.imageUrl : null,
				},
			};
		case 'absence.create':
			// The cleaning rota owns both forms and reads only the chore draft key.
			return {
				module: 'chore',
				draft: {
					queueEditId: action.id,
					queueEditType: action.type,
					absenceMemberId:
						typeof action.payload.memberId === 'string' ? action.payload.memberId : '',
					absenceStartDate:
						typeof action.payload.startDate === 'string' ? action.payload.startDate : '',
					absenceEndDate: typeof action.payload.endDate === 'string' ? action.payload.endDate : '',
					absenceReason: typeof action.payload.reason === 'string' ? action.payload.reason : '',
					openAbsencesPanel: true,
				},
			};
		case 'chore.create':
			return {
				module: 'chore',
				draft: {
					queueEditId: action.id,
					queueEditType: action.type,
					title: String(action.payload.title ?? ''),
					recurrenceType: action.payload.recurrenceType === 'months' ? 'months' : 'days',
					intervalDays:
						typeof action.payload.intervalDays === 'number' ? action.payload.intervalDays : 7,
					scheduleMode: action.payload.scheduleMode === 'fixed' ? 'fixed' : 'floating',
					notes: typeof action.payload.notes === 'string' ? action.payload.notes : '',
					effort:
						action.payload.effort === 2 || action.payload.effort === 3 ? action.payload.effort : 1,
					assignedMemberId:
						typeof action.payload.assignedMemberId === 'string'
							? action.payload.assignedMemberId
							: '',
					// A missing anchorAt marks a first due day the member picked.
					firstDueDay:
						typeof action.payload.nextDueAt === 'string' && !action.payload.anchorAt
							? toDayKey(action.payload.nextDueAt, timeZone)
							: '',
				},
			};
		case 'expense.create':
		case 'recurring.create':
			return {
				module: 'expense',
				draft: {
					queueEditId: action.id,
					queueEditType: action.type,
					description: String(action.payload.description ?? ''),
					...(typeof action.payload.category === 'string'
						? { category: action.payload.category }
						: {}),
					amountStr:
						typeof action.payload.amountCents === 'number'
							? formatAmountInput(action.payload.amountCents, currency, locale)
							: '',
					currency,
					imageUrl: typeof action.payload.imageUrl === 'string' ? action.payload.imageUrl : null,
					paidByMemberId:
						typeof action.payload.paidByMemberId === 'string' ? action.payload.paidByMemberId : '',
					// Re-queuing must keep the day the expense happened, not the day of the edit.
					...(action.type === 'expense.create' && typeof action.payload.occurredAt === 'string'
						? { occurredOn: isoToInputDate(action.payload.occurredAt) }
						: {}),
					splitMode: shareWeights
						? 'shares'
						: manualSplits && Object.keys(manualSplits).length > 0
							? 'manual'
							: 'equal',
					recurringIntervalMonths:
						typeof action.payload.intervalMonths === 'number'
							? action.payload.intervalMonths
							: undefined,
					recurringNextDueAt:
						typeof action.payload.nextDueAt === 'string' ? action.payload.nextDueAt : undefined,
					...(action.type === 'recurring.create' && typeof action.payload.anchorAt === 'string'
						? { recurringAnchorAt: action.payload.anchorAt }
						: {}),
					// A queued "Fixkosten nachholen" booking must keep its template link,
					// otherwise the edited booking never advances the template. Its
					// recurringNextDueAt is the template due date the booking expects.
					...(action.type === 'expense.create' &&
					typeof action.payload.recurringExpenseId === 'string'
						? {
								recurringSourceId: action.payload.recurringExpenseId,
								recurringNextDueAt:
									typeof action.payload.expectedRecurringNextDueAt === 'string'
										? action.payload.expectedRecurringNextDueAt
										: undefined,
							}
						: {}),
					...(shareWeights
						? { manualSplits: shareWeights }
						: manualSplits && Object.keys(manualSplits).length > 0
							? { manualSplits }
							: {}),
				},
			};
		case 'chore.complete':
			return null;
	}
}
