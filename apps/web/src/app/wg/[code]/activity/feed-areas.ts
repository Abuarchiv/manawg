import type { ActivityItem } from '@/composition/activity';
import type { Locale } from '@/shared/i18n/locale';
import { choreThing, eventThing, expenseThing, groceryThing, type Thing } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';

/** The parts of the app an entry can belong to, with the photo its name calls for. */
const THINGS = {
	pinboard: postThing,
	chores: choreThing,
	absences: () => 'suitcase',
	shopping: groceryThing,
	supplies: groceryThing,
	calendar: eventThing,
	expenses: expenseThing,
	recurring: expenseThing,
} as const satisfies Record<string, (name: string, ui: Locale) => Thing | undefined>;
export type Area = keyof typeof THINGS;
/** Members, invitations and settings belong to the flat itself. */
export type AreaFilter = Area | 'flat';

/** Deeds that happen several times in a row and then share one heading. */
export type Bundled = 'bought' | 'added' | 'fixedCosts' | 'charged' | 'supplies' | 'chores';
/** What happened, in the few words that stand on a picture or above a group. */
export type Deed = Bundled | 'done' | 'paid';

/** The link of a row tells where its entry is. */
export function areaOf({ href = '' }: ActivityItem): Area | undefined {
	if (href.includes('recurring')) return 'recurring';
	if (href.includes('absence')) return 'absences';
	const page = /^\/(\w+)/.exec(href)?.[1];
	return page && page in THINGS ? (page as Area) : undefined;
}

export function thingOf({ change }: ActivityItem, area: Area | undefined, ui: Locale, name = '') {
	if (change === 'joined') return 'keys';
	// Payments and reminders are about money, not about one expense.
	if (area === 'expenses' && !name) return 'coins';
	return area && (name || area === 'absences') ? THINGS[area](name, ui) : undefined;
}

export function deedOf({ change, subject }: ActivityItem, area: Area | undefined) {
	if (!subject) return undefined;
	switch (change) {
		case 'bought':
		case 'added':
		case 'done':
		case 'paid':
		case 'charged':
			return change;
		case 'created':
			if (area === 'recurring') return 'fixedCosts';
			return area === 'supplies' || area === 'chores' ? area : undefined;
		default:
			return undefined;
	}
}
