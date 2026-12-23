// Lets `node --test` load the app's pure modules: `~/` and `@/` as in tsconfig.json, and paths
// without an extension as the bundler accepts them. Node strips the types itself.
import { existsSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOTS = {
	'~/': new URL('../src/', import.meta.url),
	'@/': new URL('../../web/src/', import.meta.url),
};
const SUFFIXES = ['', '.ts', '.tsx', '/index.ts'];

registerHooks({
	resolve(specifier, context, nextResolve) {
		const root = ROOTS[specifier.slice(0, 2)];
		const base = root
			? new URL(specifier.slice(2), root)
			: specifier.startsWith('.') && context.parentURL
				? new URL(specifier, context.parentURL)
				: null;
		if (!base) return nextResolve(specifier, context);
		const suffix = SUFFIXES.find((ending) => {
			const path = fileURLToPath(base) + ending;
			return existsSync(path) && statSync(path).isFile();
		});
		return nextResolve(suffix === undefined ? specifier : base.href + suffix, context);
	},
});
