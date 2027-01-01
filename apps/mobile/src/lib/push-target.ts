export type PushTarget = {
	code: string;
	route:
		| '/'
		| '/chores'
		| '/shopping'
		| '/expenses'
		| '/chat'
		| `/chore/${string}`
		| `/expense/${string}`
		| `/post/${string}`
		| `/event/${string}`;
	/** The chat message it is about. */
	message?: string;
};

/** Pages of the web app that have a tab here; reminders are about money, events are on the plan. */
const TABS = new Map<string, PushTarget['route']>([
	['chores', '/chores'],
	['shopping', '/shopping'],
	['expenses', '/expenses'],
	['reminders', '/expenses'],
	['chat', '/chat'],
	['calendar', '/chores'],
]);

/** Where a tap on a notification leads: the flat and the page; null for anything but a flat's page. */
export function pushTarget(url: string): PushTarget | null {
	const match = /^\/wg\/([\w-]+)(?:\/([\w-]*))?(?:\?([^#]*))?(?:#(.*))?$/.exec(url);
	if (!match) return null;
	const [, code = '', page = '', query, fragment = ''] = match;
	const id = new URLSearchParams(query).get('highlight') ?? '';
	if (/^[\w-]+$/.test(id)) {
		if (page === 'expenses') return { code, route: `/expense/${id}` };
		if (page === 'chores') return { code, route: `/chore/${id}` };
		if (page === 'calendar') return { code, route: `/event/${id}` };
	}
	const post = page === 'pinboard' && /^announcement-([\w-]+)$/.exec(fragment)?.[1];
	if (post) return { code, route: `/post/${post}` };
	const message = page === 'chat' && /^message-([\w-]+)$/.exec(fragment)?.[1];
	return { code, route: TABS.get(page) ?? '/', ...(message ? { message } : {}) };
}
