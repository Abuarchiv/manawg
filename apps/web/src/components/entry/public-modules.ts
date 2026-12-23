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

const LIGHT =
	'[--stage:var(--stage-top)] [--stage-light:rgb(255_255_255/0.2)] dark:[--stage-light:rgb(255_255_255/0.05)]';
const GREEN = `${LIGHT} [--stage-top:#c6efa6] dark:[--stage-top:#23482f]`;
const ORANGE = `${LIGHT} [--stage-top:#ff8437] dark:[--stage-top:#7c2d0e]`;
const YELLOW = `${LIGHT} [--stage-top:#ffd32b] dark:[--stage-top:#54400c]`;
const PINK = `${LIGHT} [--stage-top:#ffb3c9] dark:[--stage-top:#5a2f42]`;

/**
 * Colour and photo of an area's stage. The main four stand with the same two on the start page, so
 * the photo can travel from there (StageMotion).
 */
export const MODULES: Record<PublicModuleSlug, { ground?: string; photo: Thing }> = {
	expenses: { ground: YELLOW, photo: 'pizza' },
	shopping: { ground: ORANGE, photo: 'netbag' },
	pinboard: { ground: PINK, photo: 'wateringcan' },
	chores: { ground: GREEN, photo: 'spray' },
	recurring: { ground: YELLOW, photo: 'bulb' },
	reminders: { ground: YELLOW, photo: 'piggy' },
	supplies: { ground: ORANGE, photo: 'kitchenroll' },
	calendar: { ground: PINK, photo: 'gift' },
	activity: { photo: 'laundry' },
	chat: { ground: PINK, photo: 'sofa' },
};

export function isPublicModuleSlug(slug: string): slug is PublicModuleSlug {
	return Object.hasOwn(MODULES, slug);
}
