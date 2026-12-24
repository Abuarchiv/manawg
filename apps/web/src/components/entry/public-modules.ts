import type { StagePicture } from './StagePhoto';

/** What the start page shows below the sentence, in the order of the app's tabs. */
export const PRIMARY_MODULE_SLUGS = ['chores', 'shopping', 'expenses', 'pinboard'] as const;

export type PrimaryModuleSlug = (typeof PRIMARY_MODULE_SLUGS)[number];

export type PublicModuleSlug =
	| PrimaryModuleSlug
	| 'recurring'
	| 'reminders'
	| 'supplies'
	| 'calendar'
	| 'activity'
	| 'chat';

/** Engraving on an area's stage. */
export const MODULES: Record<PublicModuleSlug, { photo: StagePicture }> = {
	expenses: { photo: 'scales' },
	shopping: { photo: 'market' },
	pinboard: { photo: 'theatre' },
	chores: { photo: 'bath' },
	recurring: { photo: 'loom' },
	reminders: { photo: 'messenger' },
	supplies: { photo: 'cornucopia' },
	calendar: { photo: 'loom' },
	activity: { photo: 'frieze' },
	chat: { photo: 'lyre' },
};

/** Pages of an area that have no tab, offered below its example. */
export const RELATED_MODULES: Partial<Record<PublicModuleSlug, readonly PublicModuleSlug[]>> = {
	chores: ['calendar'],
	shopping: ['supplies'],
	expenses: ['recurring', 'reminders'],
	pinboard: ['activity'],
};

export function isPublicModuleSlug(slug: string): slug is PublicModuleSlug {
	return Object.hasOwn(MODULES, slug);
}
