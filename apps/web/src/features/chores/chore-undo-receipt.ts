import { readDraft, writeDraft } from '@/core/offline/drafts';
import { isRecord } from '@/core/utils/is-record';
import { MS_PER_DAY } from '@/core/utils/time';
import type { ChoreCompletionReceipt } from '@/features/chores/chore-completion';
import type { Chore } from '@/features/chores/components/chore-types';

interface Owner {
	shareCode: string;
	memberId: string;
}

type Kept = Record<string, { at: number; receipt: ChoreCompletionReceipt }>;

const storageKey = ({ shareCode, memberId }: Owner) => `manawg:chore-undo:${shareCode}:${memberId}`;

/** As long as the server takes a completion back. */
function recent(owner: Owner, now: number): Kept {
	const kept = readDraft<Kept>(storageKey(owner)) ?? {};
	return Object.fromEntries(
		Object.entries(kept).filter(
			([, entry]) => isRecord(entry) && isRecord(entry.receipt) && now - entry.at < MS_PER_DAY,
		),
	);
}

/** Remembers on this device what a completion changed, so it can be taken back later that day. */
export function keepReceipt(
	owner: Owner,
	choreId: string,
	receipt: ChoreCompletionReceipt,
	now = Date.now(),
): void {
	writeDraft(storageKey(owner), { ...recent(owner, now), [choreId]: { at: now, receipt } });
}

/** The receipt of the last completion, while the chore still is as that completion left it. */
export function keptReceipt(
	owner: Owner,
	chore: Pick<Chore, 'id' | 'nextDueAt' | 'assignedMemberId' | 'anchorAt'>,
	now = Date.now(),
): ChoreCompletionReceipt | null {
	const receipt = recent(owner, now)[chore.id]?.receipt;
	// A new rhythm moves the anchor and may leave the date and the person as they were.
	const { anchorAt = chore.anchorAt } = receipt?.after ?? {};
	return receipt &&
		Date.parse(receipt.after.nextDueAt) === Date.parse(chore.nextDueAt) &&
		(!anchorAt || !chore.anchorAt || Date.parse(anchorAt) === Date.parse(chore.anchorAt)) &&
		receipt.after.assignedMemberId === (chore.assignedMemberId ?? null)
		? receipt
		: null;
}
