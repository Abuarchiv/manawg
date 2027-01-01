import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import catalogs from '@/shared/i18n/messages';
import nativeMessages from '~/lib/native-messages';

const SOURCES = fileURLToPath(new URL('..', import.meta.url));

function messageOf(key: string): unknown {
	return key
		.split('.')
		.reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], {
			...catalogs.de,
			native: nativeMessages.de,
		});
}

/** The arguments of a text: what stands in its outermost braces, before the forms of a plural. */
function argumentsOf(message: string): string[] {
	const names: string[] = [];
	let depth = 0;
	for (const [token, name] of message.matchAll(/\{(\w*)|\}/g)) {
		if (token === '}') depth -= 1;
		else if (depth++ === 0 && name) names.push(name);
	}
	return names;
}

/** The text of every `t(…)` and `rich(…)` call, up to its closing bracket. */
function* calls(source: string) {
	for (const { index, 0: head } of source.matchAll(/\b(?:t|rich)\(/g)) {
		let depth = 1;
		let end = index + head.length;
		while (depth > 0 && end < source.length) {
			if (source[end] === '(') depth += 1;
			if (source[end] === ')') depth -= 1;
			end += 1;
		}
		yield source.slice(index, end);
	}
}

// A text of the web app that gains an argument shows its bare key in the native app otherwise.
test('every text gets the arguments it names', () => {
	const missing: string[] = [];
	for (const file of readdirSync(SOURCES, { recursive: true, encoding: 'utf8' })) {
		if (!/(?<!\.test)\.tsx?$/.test(file)) continue;
		for (const call of calls(readFileSync(SOURCES + file, 'utf8'))) {
			// Values made by a function are not readable here.
			if (/',\s*\w+\(/.test(call)) continue;
			for (const [, key] of call.matchAll(/'([a-z][\w-]*(?:\.\w+)+)'/gi)) {
				const message = messageOf(key);
				if (typeof message !== 'string') continue;
				for (const name of argumentsOf(message))
					if (!new RegExp(`\\b${name}\\b\\s*[:,}]`).test(call.replaceAll(/'[^']*'/g, "''")))
						missing.push(`${file}: ${key} needs ${name}`);
			}
		}
	}
	assert.deepEqual(missing, []);
});
