import type { RecurrenceType } from '@/features/chores/components/chore-types';
import type { Message } from '@/shared/i18n/message';

export interface StarterChore {
	title: Message;
	intervalDays: number;
	recurrenceType: RecurrenceType;
}

/** Usual chores of a flat, offered while the plan is empty. */
export const STARTER_CHORES: ReadonlyArray<StarterChore> = [
	{ title: { key: 'chores.templates.bathroom' }, intervalDays: 7, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.kitchen' }, intervalDays: 7, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.vacuum' }, intervalDays: 7, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.mopping' }, intervalDays: 14, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.rubbish' }, intervalDays: 3, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.recycling' }, intervalDays: 14, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.dishwasher' }, intervalDays: 1, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.fridge' }, intervalDays: 1, recurrenceType: 'months' },
	{ title: { key: 'chores.templates.stairwell' }, intervalDays: 14, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.towels' }, intervalDays: 7, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.windows' }, intervalDays: 3, recurrenceType: 'months' },
	{ title: { key: 'chores.templates.plants' }, intervalDays: 3, recurrenceType: 'days' },
];
