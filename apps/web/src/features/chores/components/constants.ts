import type { RecurrenceType } from '@/features/chores/components/chore-types';
import type { Message } from '@/shared/i18n/message';

interface QuickChoreTemplate {
	title: Message;
	intervalDays: number;
	recurrenceType: RecurrenceType;
}

export const QUICK_CHORE_TEMPLATES: ReadonlyArray<QuickChoreTemplate> = [
	{ title: { key: 'chores.templates.bathroom' }, intervalDays: 7, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.kitchen' }, intervalDays: 7, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.rubbish' }, intervalDays: 3, recurrenceType: 'days' },
	{ title: { key: 'chores.templates.hallway' }, intervalDays: 14, recurrenceType: 'days' },
];
