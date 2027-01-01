type Feature =
	| 'expenses'
	| 'settlement'
	| 'recurring'
	| 'chores'
	| 'shopping'
	| 'supplies'
	| 'pinboard'
	| 'chat'
	| 'calendar'
	| 'import';
type Action = 'create' | 'update' | 'delete' | 'complete';

export interface FeatureUse {
	feature: Feature;
	action: Action;
}

type Body = Record<string, unknown>;
type Rule = [
	methods: string,
	path: RegExp,
	feature: Feature,
	action: Action | ((body: Body) => Action | null),
];

const BY_METHOD: Record<string, Action> = {
	POST: 'create',
	PATCH: 'update',
	PUT: 'update',
	DELETE: 'delete',
};
const byMethod = (methods: string, path: RegExp, feature: Feature): Rule[] =>
	methods.split(' ').map((method) => [method, path, feature, BY_METHOD[method] as Action]);

const ID = '/[^/]+';

/**
 * The writes under `/api/wg/{code}` that count as using a feature; the first match wins. Anything
 * not listed counts as nothing: reads, read receipts, members, invites, settings, reminders,
 * reports, "I am going shopping", import previews and the account and auth routes.
 */
const RULES: Rule[] = [
	...byMethod('POST', /^expenses$/, 'expenses'),
	...byMethod('PATCH DELETE', new RegExp(`^expenses${ID}$`), 'expenses'),
	// `{ settled: false }` takes a settlement back.
	[
		'POST',
		new RegExp(`^expenses${ID}/splits${ID}/settle$`),
		'settlement',
		(body) => (body.settled === false ? 'delete' : 'complete'),
	],
	['POST', /^expenses\/settle-batch$/, 'settlement', 'complete'],
	...byMethod('POST', /^payments\/manual$/, 'settlement'),
	...byMethod('DELETE', new RegExp(`^payments/manual${ID}$`), 'settlement'),

	...byMethod('POST DELETE', /^recurring-expenses$/, 'recurring'),
	// The same PATCH edits a template or only moves its due date on after a booking. The booking
	// already counts as an expense.
	[
		'PATCH',
		/^recurring-expenses$/,
		'recurring',
		(body) =>
			Object.keys(body).every((key) => key === 'id' || key === 'expectedNextDueAt')
				? null
				: 'update',
	],
	...byMethod('PATCH DELETE', new RegExp(`^recurring-expenses${ID}$`), 'recurring'),

	['POST', new RegExp(`^chores${ID}/complete$`), 'chores', 'complete'],
	// Undo, skip, restarting the plan and handing over an absent person's chores change the plan.
	['POST', new RegExp(`^chores${ID}/(complete/undo|skip)$`), 'chores', 'update'],
	['POST', new RegExp(`^(chores/restart|absences${ID}/handover)$`), 'chores', 'update'],
	...byMethod('POST', /^(chores|absences)$/, 'chores'),
	...byMethod('PATCH DELETE', new RegExp(`^chores${ID}$`), 'chores'),
	...byMethod('DELETE', new RegExp(`^absences${ID}$`), 'chores'),

	...byMethod('POST DELETE', /^shopping$/, 'shopping'),
	[
		'PATCH',
		new RegExp(`^shopping${ID}$`),
		'shopping',
		(body) => (body.bought === true ? 'complete' : 'update'),
	],
	...byMethod('DELETE', new RegExp(`^shopping${ID}$`), 'shopping'),

	...byMethod('POST', /^inventory$/, 'supplies'),
	['POST', new RegExp(`^inventory${ID}/consume$`), 'supplies', 'update'],
	...byMethod('PATCH DELETE', new RegExp(`^inventory${ID}$`), 'supplies'),

	['POST', new RegExp(`^announcements${ID}/reactions$`), 'pinboard', 'update'],
	...byMethod('POST', new RegExp(`^announcements(${ID}/comments)?$`), 'pinboard'),
	...byMethod('PATCH DELETE', new RegExp(`^announcements${ID}(/comments${ID})?$`), 'pinboard'),

	// Adding and taking back a reaction both change a message.
	['POST', new RegExp(`^chat/messages${ID}/reactions$`), 'chat', 'update'],
	['DELETE', new RegExp(`^chat/messages${ID}/reactions$`), 'chat', 'update'],
	...byMethod('POST', /^chat\/messages$/, 'chat'),
	...byMethod('PATCH DELETE', new RegExp(`^chat/messages${ID}$`), 'chat'),

	[
		'POST',
		new RegExp(`^events${ID}/occurrence$`),
		'calendar',
		(body) => (body.action === 'cancel' ? 'delete' : 'update'),
	],
	...byMethod('POST', /^events$/, 'calendar'),
	...byMethod('PATCH DELETE', new RegExp(`^events${ID}$`), 'calendar'),
	...byMethod('POST PATCH DELETE', /^calendar-subscription$/, 'calendar'),

	...byMethod('POST', /^imports\/commit$/, 'import'),
	...byMethod('DELETE', new RegExp(`^imports${ID}$`), 'import'),
];

/**
 * Which feature a successful write used, or null when it does not count. The web app hands in the
 * JSON it sent, the native app the object.
 */
export function featureUsed(method: string, path: string, body?: unknown): FeatureUse | null {
	const route = /^\/api\/wg\/[^/]+\/([^?#]+)/.exec(path)?.[1];
	if (!route) return null;
	const rule = RULES.find(([verb, pattern]) => verb === method && pattern.test(route));
	if (!rule) return null;
	const [, , feature, action] = rule;
	if (typeof action !== 'function') return { feature, action };
	let parsed: unknown;
	try {
		parsed = typeof body === 'string' ? JSON.parse(body) : body;
	} catch {
		parsed = undefined;
	}
	const resolved = action(parsed && typeof parsed === 'object' ? (parsed as Body) : {});
	return resolved ? { feature, action: resolved } : null;
}
