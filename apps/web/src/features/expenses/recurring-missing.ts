import { checkPaidByGuard } from './paid-by-guard';
import { canManageRecurringTemplate } from './recurring-expenses';
import { buildShareSplits, distributeCentsEqually } from './split-math';

/**
 * Fixed costs store their split as a fixed list of people, so someone who joins later is left out
 * of every further booking. These rules find those templates and build the split with them in it.
 */

interface Housemate {
	id: string;
	active: boolean;
	joinedAt?: string | undefined;
}

interface TemplateSplit {
	debtorMemberId: string;
	amountCents: number;
	shares?: number | undefined;
}

interface Template {
	id: string;
	paidByMemberId: string;
	amountCents: number;
	createdByMemberId?: string | undefined;
	createdAt?: string | undefined;
	updatedAt?: string | undefined;
	nextDueAt: string;
	pausedAt: string | null;
	splits: TemplateSplit[];
}

/**
 * Who moved in after this template was created and has no share in it. Empty unless everyone who
 * lived there at that time (and still does) is in the split: a template shared by only some of
 * them was split that way on purpose.
 */
export function missingFromTemplate(template: Template, members: readonly Housemate[]): string[] {
	if (template.pausedAt !== null || !template.createdAt || template.splits.length === 0) return [];
	const created = Date.parse(template.createdAt);
	const debtors = new Set(template.splits.map((split) => split.debtorMemberId));
	const active = members.filter((member) => member.active);
	// A template that still names someone who moved out is not booked and has its own notice.
	const activeIds = new Set(active.map((member) => member.id));
	if (![...debtors, template.paidByMemberId].every((id) => activeIds.has(id))) return [];
	const missing: string[] = [];
	for (const member of active) {
		if (!member.joinedAt || debtors.has(member.id)) continue;
		if (Date.parse(member.joinedAt) <= created) return [];
		// Whoever pays it was put there after moving in, without a share of their own.
		if (member.id !== template.paidByMemberId) missing.push(member.id);
	}
	return missing;
}

/**
 * The template's split with these people in it: an equal split stays equal, a split by shares gives
 * each of them one share. Null for custom amounts, where no rule says who pays how much.
 */
export function splitsWith(
	template: Pick<Template, 'amountCents' | 'splits'>,
	memberIds: readonly string[],
): TemplateSplit[] | null {
	const { amountCents, splits } = template;
	if (splits.every((split) => split.shares !== undefined)) {
		return buildShareSplits(amountCents, [
			...splits.map(({ debtorMemberId, shares }) => ({ debtorMemberId, shares: shares ?? 1 })),
			...memberIds.map((debtorMemberId) => ({ debtorMemberId, shares: 1 })),
		]);
	}
	const base = Math.floor(amountCents / splits.length);
	const even =
		splits.every((split) => split.amountCents === base || split.amountCents === base + 1) &&
		splits.reduce((sum, split) => sum + split.amountCents, 0) === amountCents;
	if (!even) return null;
	const ids = [...splits.map((split) => split.debtorMemberId), ...memberIds];
	const cents = distributeCentsEqually(amountCents, ids);
	return ids.map((debtorMemberId, index) => ({ debtorMemberId, amountCents: cents[index] ?? 0 }));
}

/** Marks "leave it like this" for one person on one template. */
export function missingKey(templateId: string, memberId: string): string {
	return `${templateId}:${memberId}`;
}

export interface MissingTemplate<T extends Template> {
	template: T;
	missing: string[];
	/** Null when the amounts have to be changed by hand. */
	splits: TemplateSplit[] | null;
}

/** The templates this member may change and that leave out someone who moved in later. */
export function templatesMissingPeople<T extends Template>(
	templates: readonly T[],
	members: readonly Housemate[],
	viewer: { memberId: string; isAdmin: boolean },
	leftAsIs: ReadonlySet<string> = new Set(),
): MissingTemplate<T>[] {
	return templates.flatMap((template) => {
		if (!canManageRecurringTemplate(template, viewer.memberId, viewer.isAdmin)) return [];
		const missing = missingFromTemplate(template, members).filter(
			(id) => id !== viewer.memberId && !leftAsIs.has(missingKey(template.id, id)),
		);
		if (missing.length === 0) return [];
		const splits = splitsWith(template, missing);
		// The server refuses a change that leaves the editor out while somebody else pays.
		if (splits && !checkPaidByGuard(template.paidByMemberId, viewer.memberId, splits).ok) {
			return [];
		}
		return [{ template, missing, splits }];
	});
}

/** Body of the template PATCH; the versions make a concurrent change win and a retry harmless. */
export function takeInBody(template: Template, splits: TemplateSplit[]) {
	return {
		splits,
		expectedNextDueAt: template.nextDueAt,
		...(template.updatedAt ? { expectedUpdatedAt: template.updatedAt } : {}),
	};
}
