type ActivityKind =
	| 'expense'
	| 'shopping'
	| 'announcement'
	| 'chore'
	| 'recurring'
	| 'absence'
	| 'audit';

/** What happened to the entry a row links to. */
export type ActivityChange =
	| 'created'
	| 'edited'
	| 'deleted'
	| 'posted'
	| 'resolved'
	| 'reopened'
	| 'answered'
	| 'answerEdited'
	| 'answerDeleted'
	| 'added'
	| 'bought'
	| 'relisted'
	| 'done'
	| 'undone'
	| 'skipped'
	| 'paid'
	| 'repriced'
	| 'settled'
	| 'unsettled'
	| 'charged'
	| 'paused'
	| 'resumed'
	| 'used'
	| 'joined';

/** Most purchases and most other rows of the dashboard payload; older ones are left out. */
export const ACTIVITY_LIMIT = 24;

export interface PostAnswer {
	memberName: string;
	text: string;
	timestamp: string;
}

export interface ActivityItem {
	id: string;
	kind: ActivityKind;
	timestamp: string;
	memberId?: string | null;
	memberName: string;
	/** Who wrote the text of an expense, where that is known; `memberId` paid it. */
	authorMemberId?: string | null;
	text: string;
	/** `text` for the reader's own rows ("hast … gekauft"); absent when it reads the same. */
	selfText?: string;
	/** True when `text` is a server-built sentence ("hat …"), not user content. */
	sentence?: boolean;
	/** Bare name of the entry: what was done, bought, paid or posted; absent for settings. */
	subject?: string;
	change?: ActivityChange;
	/** Who wrote the post an edit or an answer belongs to; `subject` holds their words. */
	postAuthor?: { id: string; name: string };
	/** Answers below a post. */
	comments?: number;
	/** The newest of those answers. */
	answer?: PostAnswer;
	/** What a post is: info, question, problem, request or decision. */
	postKind?: string;
	detail?: string;
	amountCents?: number;
	/** What it cost before a new price. */
	previousAmountCents?: number;
	currency?: string;
	/** How much was taken out of the supplies. */
	used?: { quantity: number; unit: string };
	href?: string;
}

/** A feed row as the dashboard and the feed list show it; only the full chronicle guarantees an id. */
export type FeedActivityItem = Omit<ActivityItem, 'id'> & { id?: string };
