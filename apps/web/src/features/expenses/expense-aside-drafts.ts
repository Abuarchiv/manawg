import { readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import { isRecord } from '@/core/utils/is-record';
import { type ExpenseDraft, parseDraftEditTarget } from '@/features/expenses/expense-form-draft';

/** Drafts that wait while the form edits something else, the latest last. */
function readAside(key: string): ExpenseDraft[] {
	const stored = readDraft(key);
	if (!stored) return [];
	// Earlier versions kept a single draft here.
	return Array.isArray(stored.drafts) ? stored.drafts.filter(isRecord) : [stored];
}

function editedId(draft: ExpenseDraft): string | undefined {
	const target = parseDraftEditTarget(draft.editingExpense);
	return target.kind === 'valid' ? target.reference.id : undefined;
}

/** One draft per expense: only an older version of the same edit gives way. */
export function putAside(key: string, draft: ExpenseDraft): void {
	const id = editedId(draft);
	const others = readAside(key).filter((other) => !id || editedId(other) !== id);
	writeDraft(key, { drafts: [...others, draft] });
}

/** Takes out the draft that waited last, or the last new expense with `onlyNew`. */
export function takeAside(key: string, onlyNew = false): ExpenseDraft | undefined {
	const drafts = readAside(key);
	const draft = drafts.findLast((other) => !onlyNew || !other.editingExpense);
	if (!draft) return undefined;
	const rest = drafts.filter((other) => other !== draft);
	if (rest.length > 0) writeDraft(key, { drafts: rest });
	else removeDraft(key);
	return draft;
}
