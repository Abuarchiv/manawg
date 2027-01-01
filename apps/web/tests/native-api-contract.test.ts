import assert from 'node:assert/strict';
import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

// An installed app stays on a phone for months, so the routes it calls must keep answering. A line
// may only go once MIN_APP_VERSION is above every released version that calls it.
const NATIVE_ROUTES: [method: string, path: string][] = [
	['GET', '/api/health'],
	['DELETE', '/api/account'],
	['PATCH', '/api/account'],
	['GET', '/api/auth/identities'],
	['POST', '/api/auth/code-request'],
	['POST', '/api/auth/code-verify'],
	['POST', '/api/auth/sign-in'],
	['POST', '/api/auth/sign-out'],
	['POST', '/api/wg'],
	['GET', '/api/wg/mine'],
	['GET', '/api/wg/invites/:id'],
	['GET', '/api/wg/invites/:id/preview'],
	['GET', '/api/wg/:id/dashboard'],
	['POST', '/api/wg/:id/invites'],
	['GET', '/api/wg/:id/members'],
	['POST', '/api/wg/:id/members'],
	['GET', '/api/wg/:id/members/:id'],
	['PATCH', '/api/wg/:id/members/:id'],
	['POST', '/api/wg/:id/members/:id/admin'],
	['GET', '/api/wg/:id/shopping'],
	['POST', '/api/wg/:id/shopping'],
	['DELETE', '/api/wg/:id/shopping'],
	['PATCH', '/api/wg/:id/shopping/:id'],
	['DELETE', '/api/wg/:id/shopping/:id'],
	['GET', '/api/wg/:id/chores'],
	['POST', '/api/wg/:id/chores'],
	['PATCH', '/api/wg/:id/chores/:id'],
	['DELETE', '/api/wg/:id/chores/:id'],
	['POST', '/api/wg/:id/chores/:id/complete'],
	['POST', '/api/wg/:id/chores/:id/complete/undo'],
	['POST', '/api/wg/:id/chores/:id/skip'],
	['POST', '/api/wg/:id/chores/:id/remind'],
	['GET', '/api/wg/:id/absences'],
	['POST', '/api/wg/:id/absences'],
	['PATCH', '/api/wg/:id/absences/:id'],
	['DELETE', '/api/wg/:id/absences/:id'],
	['POST', '/api/wg/:id/absences/:id/handover'],
	['GET', '/api/wg/:id/expenses'],
	['POST', '/api/wg/:id/expenses'],
	['PATCH', '/api/wg/:id/expenses/:id'],
	['DELETE', '/api/wg/:id/expenses/:id'],
	['GET', '/api/wg/:id/recurring-expenses'],
	['POST', '/api/wg/:id/recurring-expenses'],
	['PATCH', '/api/wg/:id/recurring-expenses/:id'],
	['DELETE', '/api/wg/:id/recurring-expenses/:id'],
	['POST', '/api/wg/:id/payments/manual'],
	['DELETE', '/api/wg/:id/payments/manual/:id'],
	['GET', '/api/wg/:id/announcements'],
	['POST', '/api/wg/:id/announcements'],
	['PATCH', '/api/wg/:id/announcements/:id'],
	['DELETE', '/api/wg/:id/announcements/:id'],
	['POST', '/api/wg/:id/announcements/:id/reactions'],
	['POST', '/api/wg/:id/announcements/:id/comments'],
	['DELETE', '/api/wg/:id/announcements/:id/comments/:id'],
	['GET', '/api/wg/:id/events'],
	['POST', '/api/wg/:id/events'],
	['GET', '/api/wg/:id/events/:id'],
	['PATCH', '/api/wg/:id/events/:id'],
	['DELETE', '/api/wg/:id/events/:id'],
	['POST', '/api/wg/:id/events/:id/occurrence'],
	// The chat calls these through the logic it shares with the web app.
	['GET', '/api/wg/:id/chat/messages'],
	['POST', '/api/wg/:id/chat/messages'],
	['POST', '/api/wg/:id/chat/messages/:id/reactions'],
	['DELETE', '/api/wg/:id/chat/messages/:id/reactions'],
	['PATCH', '/api/wg/:id/chat/messages/:id'],
	['DELETE', '/api/wg/:id/chat/messages/:id'],
	['POST', '/api/wg/:id/chat/read'],
	['GET', '/api/wg/:id/chat/unread-count'],
	['GET', '/api/wg/:id/reminders'],
	['POST', '/api/wg/:id/reminders'],
	['POST', '/api/wg/:id/reports'],
	['GET', '/api/wg/:id/notifications'],
	['POST', '/api/wg/:id/notifications'],
	['PATCH', '/api/wg/:id/notifications'],
];

const APP_DIR = fileURLToPath(new URL('../src/app', import.meta.url));
const NATIVE_DIR = fileURLToPath(new URL('../../mobile/src', import.meta.url));

/** The route file that answers a path: a folder of that name first, then the dynamic one. */
function routeFile(route: string): string {
	let dir = APP_DIR;
	for (const segment of route.split('/').filter(Boolean)) {
		const dynamic = readdirSync(dir).find((name) => name.startsWith('['));
		const next =
			segment !== ':id' && existsSync(path.join(dir, segment)) ? segment : (dynamic ?? segment);
		dir = path.join(dir, next);
		assert.ok(existsSync(dir), `${route} has a route folder`);
	}
	return path.join(dir, 'route.ts');
}

/** The arguments of a call, from behind its opening bracket to the matching closing one. */
function argumentsAt(source: string, start: number): string {
	let depth = 1;
	let end = start;
	while (depth > 0 && end < source.length) {
		if (source[end] === '(') depth += 1;
		if (source[end] === ')') depth -= 1;
		end += 1;
	}
	return source.slice(start, end - 1).trim();
}

const LITERAL = /^(['"`])(.*?)\1/;

/** The path a call names: a literal, `flatPath(flat, …)`, or a constant of the file with either. */
function pathOf(argument: string, source: string): string | null {
	const flat = /^flatPath\(\s*\w+,\s*/.exec(argument);
	const literal = LITERAL.exec(flat ? argument.slice(flat[0].length) : argument)?.[2];
	if (literal !== undefined) {
		const route = literal.replace(/\$\{API_URL\}/, '').replace(/\$\{[^}]*\}/g, ':id');
		return flat ? `/api/wg/:id/${route}` : route;
	}
	const name = /^(\w+)\b(?!\()/.exec(argument)?.[1];
	const value = name && new RegExp(`const ${name} = ([^;]+);`).exec(source)?.[1];
	return value ? pathOf(value, source) : null;
}

/** Every request in the source of the app as `METHOD path`. */
function nativeCalls(): string[] {
	const calls: string[] = [];
	for (const file of globSync('**/*.{ts,tsx}', { cwd: NATIVE_DIR })) {
		if (file.endsWith('.test.ts')) continue;
		const source = readFileSync(path.join(NATIVE_DIR, file), 'utf8');
		for (const match of source.matchAll(
			/(?<!function )\b(api|useFlatQuery|fetch)(?:<[^(]*>)?\(/g,
		)) {
			const args = argumentsAt(source, match.index + match[0].length);
			// The shared helpers pass on what their callers name.
			if (/^(flatPath\(flat, resource\)|`\$\{API_URL\}\$\{path\}`|path, \{)/.test(args)) {
				continue;
			}
			const named = pathOf(args, source)?.replace(/\?.*/, '');
			const route = match[1] === 'useFlatQuery' ? named && `/api/wg/:id/${named}` : named;
			assert.ok(route, `${file}: cannot read the path of ${match[1]}(${args.slice(0, 60)}`);
			calls.push(`${/\bmethod: '(\w+)'/.exec(args)?.[1] ?? 'GET'} ${route}`);
		}
	}
	return calls;
}

test('every route an installed native app calls still answers its method', () => {
	for (const [method, route] of NATIVE_ROUTES) {
		assert.match(
			readFileSync(routeFile(route), 'utf8'),
			// Also a handler the route file only passes on from the file beside it.
			new RegExp(`^export (const |async function |function |\\{[^}]*\\b)${method}\\b`, 'm'),
			`${method} ${route}`,
		);
	}
});

test('every request of the native app is on the list', () => {
	const calls = new Set(nativeCalls());
	const listed = new Set(NATIVE_ROUTES.map((route) => route.join(' ')));
	assert.ok(calls.size > 0);
	assert.deepEqual([...calls].filter((call) => !listed.has(call)).sort(), []);
});
