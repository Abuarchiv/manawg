import type { Message, MessageKey } from '@/shared/i18n/message';
import { choreThing, eventThing, expenseThing, groceryThing, type Thing } from '@/shared/things';

export type Render = (message: Message) => string;

/** Deeds that happen several times in a row and then share one heading. */
export type Bundled = 'bought' | 'added' | 'fixedCosts' | 'charged' | 'supplies' | 'chores';
/** What happened, in the few words that stand on a picture or above a group. */
export type Deed = Bundled | 'done' | 'paid';

interface Title {
	/** How the timeline words the event. */
	title: MessageKey;
	param: 'name' | 'title' | 'description' | 'amount';
	/** The sentence that says it in the feed. */
	sentence: MessageKey;
	thing: (name: string) => Thing | undefined;
	deed?: Deed;
	/** What happened to a fixed cost. */
	change?: 'updated' | 'deleted';
}

const TITLES: readonly Title[] = [
	{
		title: 'audit.timeline.shoppingBought',
		param: 'name',
		sentence: 'audit.shoppingBought.feed',
		thing: groceryThing,
		deed: 'bought',
	},
	{
		title: 'audit.timeline.shoppingAdded',
		param: 'name',
		sentence: 'audit.shoppingCreated.feed',
		thing: groceryThing,
		deed: 'added',
	},
	{
		title: 'audit.timeline.choreDone',
		param: 'title',
		sentence: 'audit.choreCompleted.feed',
		thing: choreThing,
		deed: 'done',
	},
	{
		title: 'audit.timeline.recurringFromTemplate',
		param: 'description',
		sentence: 'activity.feed.fixedCostCharged',
		thing: expenseThing,
		deed: 'charged',
	},
	{
		title: 'audit.timeline.recurringCreated',
		param: 'description',
		sentence: 'activity.feed.fixedCost',
		thing: expenseThing,
		deed: 'fixedCosts',
	},
	{
		title: 'audit.recurringUpdated.feed',
		param: 'description',
		sentence: 'activity.feed.fixedCost',
		change: 'updated',
		thing: expenseThing,
	},
	{
		title: 'audit.recurringDeleted.feed',
		param: 'description',
		sentence: 'activity.feed.fixedCost',
		change: 'deleted',
		thing: expenseThing,
	},
	{
		title: 'audit.inventoryCreated.feed',
		param: 'name',
		sentence: 'audit.inventoryCreated.feed',
		thing: groceryThing,
		deed: 'supplies',
	},
	{
		title: 'audit.choreCreated.feed',
		param: 'title',
		sentence: 'audit.choreCreated.feed',
		thing: choreThing,
		deed: 'chores',
	},
	{
		title: 'audit.eventCreated.feed',
		param: 'title',
		sentence: 'audit.eventCreated.feed',
		thing: eventThing,
	},
	{
		title: 'audit.expenseDebtSettledManual.feed',
		param: 'amount',
		sentence: 'audit.expenseDebtSettledManual.feed',
		thing: () => 'coins',
	},
];

const MARK = '\u0000';

/** The timeline carries "Milk bought"; the bare name is what the template leaves over. */
export function titleReader(render: Render) {
	const titles = TITLES.map((entry) => {
		const [before = '', after = ''] = render({
			key: entry.title,
			values: { self: 'no', [entry.param]: MARK },
		}).split(MARK);
		return { ...entry, before, after };
	});
	return (text: string) => {
		const match = titles.find(
			({ before, after }) =>
				text.length > before.length + after.length &&
				text.startsWith(before) &&
				text.endsWith(after),
		);
		return (
			match && {
				...match,
				name: text.slice(match.before.length, text.length - match.after.length),
			}
		);
	};
}
