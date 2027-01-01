// Renders the tab icons of the native app as template images (@1x, @2x, @3x) into
// apps/mobile/assets/tabs: black on transparency, tinted by the tab bar. The drawings are those of
// NavItem.tsx in the web app, outlined at rest and filled when active; where the web app cuts a
// detail out with the colour of the bar, the image has a transparent hole instead.
// Run: node scripts/generate-tab-icons.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const appRequire = createRequire(resolve(root, 'apps/web/package.json'));
const nextRequire = createRequire(appRequire.resolve('next/package.json'));
const sharp = nextRequire('sharp');
const out = resolve(root, 'apps/mobile/assets/tabs');
await mkdir(out, { recursive: true });

const OUTLINES = {
	home: 'M3 11Q3 9 5 7.5L10 3.5Q12 2 14 3.5L19 7.5Q21 9 21 11V18Q21 21 18 21H15V15Q15 12 12 12Q9 12 9 15V21H6Q3 21 3 18Z',
	plan: 'M8 2.5v3.5M16 2.5v3.5M6 4.5H18Q21 4.5 21 7.5V18Q21 21 18 21H6Q3 21 3 18V7.5Q3 4.5 6 4.5ZM8.5 13.3 11 15.8 15.7 10.8',
	shopping: 'M6 7h12q2 0 2.2 2l1 9q.3 3-3.1 3H5.9q-3.4 0-3.1-3l1-9Q4 7 6 7ZM8 10V6a4 4 0 0 1 8 0v4',
	finances:
		'M20 8H6a3 3 0 0 1-.7-5.9L17 2v6M3 5v12q0 4 4 4h11q3 0 3-3v-7q0-3-3-3M21 13h-4a2 2 0 1 0 0 4h4',
	chat: 'M12 3.5c5.2 0 9 3.4 9 8s-3.8 8-9 8c-1.1 0-2.2-.2-3.2-.5L4 20.8c-.5.2-.9-.3-.7-.8l1.1-3.4C3.5 15.2 3 13.4 3 11.5c0-4.6 3.8-8 9-8Z',
};

const STROKE = 'stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const mask = (cuts) =>
	`<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/>${cuts}</mask>`;
const cut = (d, width) =>
	`<path d="${d}" fill="none" stroke="#000" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const FILLED = {
	home: `<path d="${OUTLINES.home}" fill="#000" ${STROKE}/>`,
	plan: `<defs>${mask(cut('M8.3 13.1 11 15.8 15.9 10.6', 2.2))}</defs><path d="M8 2.5v3M16 2.5v3" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/><g mask="url(#m)"><path d="M6 4.5H18Q21 4.5 21 7.5V18Q21 21 18 21H6Q3 21 3 18V7.5Q3 4.5 6 4.5Z" fill="#000" ${STROKE}/></g>`,
	shopping: `<defs>${mask(cut('M8 10a4 4 0 0 0 8 0', 1.8))}</defs><path d="M8 7V6a4 4 0 1 1 8 0v1" fill="none" stroke="#000" stroke-width="2.1" stroke-linecap="round"/><g mask="url(#m)"><path d="M6 7h12q2 0 2.2 2l1 9q.3 3-3.1 3H5.9q-3.4 0-3.1-3l1-9Q4 7 6 7Z" fill="#000"/></g>`,
	finances: `<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="M22 12h-4a2.5 2.5 0 0 0 0 5h4" fill="#000"/></mask></defs><g mask="url(#m)"><path d="M19 6V3q0-2-2-1L5 3q-3 .7-3 4v11q0 4 4 4h12q4 0 4-4v-7q0-4-4-4H6q-2-.5 0-1Z" fill="#000"/></g><circle cx="18" cy="14.5" r="1" fill="#000"/>`,
	chat: `<path d="${OUTLINES.chat}" fill="#000" ${STROKE}/>`,
};

const SIZE = 26;
const svg = (body) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 1 22 22" width="${SIZE}" height="${SIZE}">${body}</svg>`;

for (const [name, d] of Object.entries(OUTLINES)) {
	const states = {
		[name]: svg(`<path d="${d}" fill="none" ${STROKE}/>`),
		[`${name}-filled`]: svg(FILLED[name]),
	};
	for (const [file, source] of Object.entries(states)) {
		for (const scale of [1, 2, 3]) {
			const png = await sharp(Buffer.from(source), { density: 72 * scale })
				.resize(SIZE * scale, SIZE * scale)
				.png()
				.toBuffer();
			await writeFile(resolve(out, `${file}${scale === 1 ? '' : `@${scale}x`}.png`), png);
		}
	}
}
