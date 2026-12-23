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

const GREEN = '[--stage-top:#b8e986] dark:[--stage-top:#1f3a22]';
const ORANGE = '[--stage-top:#ff8a3d] dark:[--stage-top:#5a2710]';
const YELLOW = '[--stage-top:#ffd32b] dark:[--stage-top:#3b3110]';
const NEUTRAL = '[--stage-top:#eceae5] dark:[--stage-top:#2a2a28]';

/**
 * Colour and photo of an area's stage. The main four stand with the same two on the start page, so
 * the photo can travel from there (StageMotion).
 */
export const MODULES: Record<PublicModuleSlug, { ground?: string; photo: Thing }> = {
	expenses: { ground: YELLOW, photo: 'pizza' },
	shopping: { ground: ORANGE, photo: 'netbag' },
	pinboard: { ground: NEUTRAL, photo: 'wateringcan' },
	chores: { ground: GREEN, photo: 'spray' },
	recurring: { ground: YELLOW, photo: 'bulb' },
	reminders: { ground: YELLOW, photo: 'piggy' },
	supplies: { ground: ORANGE, photo: 'kitchenroll' },
	calendar: { ground: NEUTRAL, photo: 'gift' },
	activity: { photo: 'laundry' },
	chat: { ground: NEUTRAL, photo: 'sofa' },
};

export function isPublicModuleSlug(slug: string): slug is PublicModuleSlug {
	return Object.hasOwn(MODULES, slug);
}
