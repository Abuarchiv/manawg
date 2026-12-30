export type PushTarget = {
	code: string;
	route:
		| '/'
		| '/chores'
		| '/shopping'
		| '/expenses'
		| `/chore/${string}`
		| `/expense/${string}`
		| '/recurring'
		| `/recurring/${string}`;
};

/** Pages of the web app that have a place here; reminders are about money. */
const PLACES = new Map<string, PushTarget['route']>([
	['chores', '/chores'],
	['shopping', '/shopping'],
	['expenses', '/expenses'],
	['reminders', '/expenses'],
	['recurring', '/recurring'],
]);

/** Where a tap on a notification leads: the flat and the page; null for anything but a flat's page. */
export function pushTarget(url: string): PushTarget | null {
	const match = /^\/wg\/([\w-]+)(?:\/([\w-]*))?(?:\?([^#]*))?(?:#.*)?$/.exec(url);
	if (!match) return null;
	const [, code = '', page = '', query] = match;
	const id = new URLSearchParams(query).get('highlight') ?? '';
	if (/^[\w-]+$/.test(id)) {
		if (page === 'expenses') return { code, route: `/expense/${id}` };
		if (page === 'chores') return { code, route: `/chore/${id}` };
		if (page === 'recurring') return { code, route: `/recurring/${id}` };
	}
	return { code, route: PLACES.get(page) ?? '/' };
}
