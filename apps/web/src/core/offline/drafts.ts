import { safeLocalStorage } from '@/core/utils/browser';
import { isRecord } from '@/core/utils/is-record';

export type DraftModule = 'announcement' | 'expense' | 'shopping' | 'chore' | 'absence';

export function buildDraftKey(
	shareCode: string,
	memberId: string,
	module: DraftModule | 'event',
): string {
	return `manawg:draft:${shareCode}:${memberId}:${module}`;
}

export function buildQueueEditHref(
	shareCode: string,
	module: DraftModule,
	options?: { openAbsencesPanel?: boolean },
): string {
	const encodedShareCode = encodeURIComponent(shareCode);
	if (module === 'shopping') return `/wg/${encodedShareCode}/shopping`;
	if (module === 'announcement') return `/wg/${encodedShareCode}/pinboard`;
	if (module === 'expense') return `/wg/${encodedShareCode}/expenses`;
	if (module === 'absence' || (module === 'chore' && options?.openAbsencesPanel)) {
		return `/wg/${encodedShareCode}/chores?panel=absences`;
	}
	return `/wg/${encodedShareCode}/chores`;
}

function parseDraft<T extends Record<string, unknown>>(raw: string | null): T | null {
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw) as unknown;
		return isRecord(parsed) ? (parsed as T) : null;
	} catch {
		return null;
	}
}

export function readDraft<T extends Record<string, unknown>>(key: string): T | null {
	const storage = safeLocalStorage();
	if (!storage) return null;
	try {
		return parseDraft<T>(storage.getItem(key));
	} catch {
		return null;
	}
}

export function writeDraft(key: string, draft: Record<string, unknown>): boolean {
	const storage = safeLocalStorage();
	if (!storage) return false;
	try {
		storage.setItem(key, JSON.stringify(draft));
		return true;
	} catch {
		// Draft persistence is best-effort; blocked storage must not break form input.
		return false;
	}
}

export function removeDraft(key: string): void {
	const storage = safeLocalStorage();
	if (!storage) return;
	try {
		storage.removeItem(key);
	} catch {
		// Best-effort cleanup only.
	}
}

/** Only exact, known initial values are empty; unknown fields stay protected. */
export function isEmptyModuleDraft(
	module: DraftModule,
	draft: Record<string, unknown>,
	memberId: string,
): boolean {
	const defaults: Record<DraftModule, Record<string, unknown>> = {
		expense: {
			description: '',
			category: 'other',
			amountStr: '',
			currency: null,
			imageUrl: null,
			paidByMemberId: memberId,
			splitMode: 'equal',
			manualSplits: {},
			// The form always stores its participants; everyone is the untouched state.
			participantIds: null,
			queueEditId: null,
			queueEditType: null,
			recurringIntervalMonths: 1,
			recurringNextDueAt: null,
			recurringSourceId: null,
			editingExpense: null,
		},
		shopping: { name: '', quantity: '', queueEditId: null },
		announcement: { content: '', kind: 'info', imageUrl: null, queueEditId: null },
		chore: {
			title: '',
			intervalDays: 7,
			recurrenceType: 'days',
			scheduleMode: 'floating',
			notes: '',
			effort: 1,
			assignedMemberId: '',
			firstDueDay: '',
			queueEditId: null,
		},
		absence: {
			absenceMemberId: memberId,
			absenceStartDate: '',
			absenceEndDate: '',
			absenceReason: '',
			queueEditId: null,
		},
	};
	// The cleaning rota page keeps its absence form in the same draft as the chore form.
	const known = module === 'chore' ? { ...defaults.chore, ...defaults.absence } : defaults[module];
	// A new expense starts on the last used category, so that one is untouched too.
	if (module === 'expense' && typeof draft.lastCategory === 'string') {
		known.category = draft.lastCategory;
	}
	return Object.entries(draft).every(
		([key, value]) =>
			// An expense date alone is no content: an untouched form from yesterday is still empty.
			// The remembered category is bookkeeping, not input.
			(module === 'expense' && (key === 'occurredOn' || key === 'lastCategory')) ||
			// Left behind by an edit from the queue; its id says whether one is still going on.
			(module === 'chore' && (key === 'queueEditType' || key === 'openAbsencesPanel')) ||
			(Object.hasOwn(known, key) && JSON.stringify(value) === JSON.stringify(known[key])),
	);
}
