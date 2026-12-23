import type { Thing } from '@/shared/things';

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

/**
 * Photo of an area's stage. The main four stand with the same one on the start page, so it can
 * travel from there (StageMotion).
 */
export const MODULES: Record<PublicModuleSlug, { photo: Thing }> = {
	expenses: { photo: 'pizza' },
	shopping: { photo: 'netbag' },
	pinboard: { photo: 'wateringcan' },
	chores: { photo: 'spray' },
	recurring: { photo: 'bulb' },
	reminders: { photo: 'piggy' },
	supplies: { photo: 'kitchenroll' },
	calendar: { photo: 'gift' },
	activity: { photo: 'laundry' },
	chat: { photo: 'sofa' },
};

export function isPublicModuleSlug(slug: string): slug is PublicModuleSlug {
	return Object.hasOwn(MODULES, slug);
}
