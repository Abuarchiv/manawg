// Draws every raster and vector icon from the two outlines of the Icon Composer document
// (apps/mobile/assets/AppIcon.icon): the mark, and the same mark a little smaller as its white core.
// iOS lights that document itself. Everywhere else the glass is part of the picture, so the colours
// and edges below follow what Icon Composer renders.
// Run: node scripts/generate-brand-assets.mjs
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const appRequire = createRequire(resolve(root, 'apps/web/package.json'));
const nextRequire = createRequire(appRequire.resolve('next/package.json'));
const sharp = nextRequire('sharp');
const publicDir = resolve(root, 'apps/web/public');
const mobileDir = resolve(root, 'apps/mobile/assets');

async function outline(name) {
	const svg = await readFile(resolve(mobileDir, 'AppIcon.icon/Assets', name), 'utf8');
	const d = / d="([^"]+)"/.exec(svg)?.[1];
	if (!d) throw new Error(`No outline in ${name}`);
	return d;
}
const MARK = await outline('mark.svg');
const CORE = await outline('core.svg');
const WIDTH = 416;
const HEIGHT = 346;

const down = (id, from, to, stops) =>
	`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${from}" x2="0" y2="${to}">${stops.map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}"${opacity < 1 ? ` stop-opacity="${opacity}"` : ''}/>`).join('')}</linearGradient>`;

const GLASS_DEFS = `<path id="m" fill-rule="evenodd" d="${MARK}"/><path id="c" fill-rule="evenodd" d="${CORE}"/>${down(
	'body',
	10,
	330,
	[
		[0, '#e9faf0'],
		[0.45, '#abdbbf'],
		[1, '#58ad7a'],
	],
)}${down('edge', 10, 330, [
	[0, '#fff'],
	[0.45, '#d9fbe7'],
	[1, '#86e6ae'],
])}${down('white', 30, 320, [
	[0.3, '#fff'],
	[1, '#eefaf2'],
])}<clipPath id="above"><use href="#m" y="2.2" clip-rule="evenodd"/></clipPath><clipPath id="below"><use href="#m" y="-2.2" clip-rule="evenodd"/></clipPath><filter id="soft" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="9"/></filter>`;

/** The mark as white glass: shadow, dark sides, light upper and lower edge, green body, white core. */
const GLASS = `<use href="#m" y="13" fill="#002a10" opacity=".38" filter="url(#soft)"/><g fill="#00420f" opacity=".85"><use href="#m" x="-2.2"/><use href="#m" x="2.2"/></g><use href="#m" fill="url(#edge)"/><g clip-path="url(#above)"><use href="#m" fill="url(#body)" clip-path="url(#below)"/></g><g fill="#1f7a48" opacity=".45"><use href="#c" x="-2"/><use href="#c" x="2"/></g><use href="#c" fill="url(#white)"/>`;

/** Below 40 px the glass is finer than a pixel: a plain mark with a wider aperture stays readable. */
const plain = (hole) =>
	`<defs><mask id="hole" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="#fff"/><circle cx="207" cy="175" r="${hole}"/></mask></defs><path d="${MARK}" fill-rule="evenodd" fill="#fff" mask="url(#hole)"/>`;

const round = (value) => Number(value.toFixed(2));

/** Puts the mark in the middle of a square, `fraction` of it wide. */
function centre(size, fraction, content) {
	const scale = (size * fraction) / WIDTH;
	return `<g transform="translate(${round((size - WIDTH * scale) / 2)} ${round((size - HEIGHT * scale) / 2)}) scale(${scale.toFixed(4)})">${content}</g>`;
}

/** The continuous corner of an iOS icon, 512 px wide. */
const TILE = (() => {
	const r = 132;
	const corner = [
		[1.52866, 0],
		[1.08849, 0],
		[0.86841, 0],
		[0.66993, 0.0655],
		[0.63149, 0.07491],
		[0.37282, 0.16906],
		[0.16906, 0.37282],
		[0.07491, 0.63149],
		[0, 0.86841],
		[0, 1.08849],
		[0, 1.52866],
	];
	const turn = [
		([x, y]) => [512 - x * r, y * r],
		([x, y]) => [512 - y * r, 512 - x * r],
		([x, y]) => [x * r, 512 - y * r],
		([x, y]) => [y * r, x * r],
	];
	const path = turn.map((place, index) => {
		const [start, a, b, c, d, e, f, g, h, i, end] = corner.map((point) =>
			place(point).map(round).join(' '),
		);
		return `${index ? 'L' : 'M'}${start}C${a} ${b} ${c}L${d}C${e} ${f} ${g}C${h} ${i} ${end}`;
	});
	return `${path.join('')}Z`;
})();

const GROUND = down('ground', 0, 512, [
	[0, '#109a53'],
	[1, '#075229'],
]);

/** `cut` gives the tile its own corners and lit edge; without it the platform cuts and lights it. */
function tile({ fraction = 0.62, hole, cut = false }) {
	const rim = down('rim', 0, 512, [
		[0, '#8ff0ba', 0.95],
		[0.12, '#8ff0ba', 0.12],
		[0.88, '#8ff0ba', 0.08],
		[1, '#8ff0ba', 0.6],
	]);
	const ground = cut
		? `<path d="${TILE}" fill="url(#ground)"/>${hole ? '' : `<g clip-path="url(#tile)"><g fill="none" stroke="url(#rim)"><path d="${TILE}" stroke-width="28" opacity=".22"/><path d="${TILE}" stroke-width="6"/></g></g>`}`
		: '<rect width="512" height="512" fill="url(#ground)"/>';
	const defs = `${GROUND}${cut && !hole ? `${rim}<clipPath id="tile"><path d="${TILE}"/></clipPath>` : ''}${hole ? '' : GLASS_DEFS}`;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><title>ManaWG</title><defs>${defs}</defs>${ground}${centre(512, fraction, hole ? plain(hole) : GLASS)}</svg>`;
}
const onClear = (size, height, content, defs = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${height}" viewBox="0 0 ${size} ${height}"><defs>${defs}</defs>${content}</svg>`;

async function png(destination, svg, size, { opaque = false } = {}) {
	const image = sharp(Buffer.from(svg), { density: 288 }).resize(size);
	await (opaque ? image.flatten({ background: '#0a6938' }) : image)
		.png({ compressionLevel: 9 })
		.toFile(destination);
	const { width, hasAlpha } = await sharp(destination).metadata();
	if (width !== size || hasAlpha === opaque) throw new Error(`Invalid brand asset: ${destination}`);
}

await writeFile(resolve(publicDir, 'icon.svg'), `${tile({ cut: true })}\n`);
await writeFile(
	resolve(publicDir, 'favicon.svg'),
	`${tile({ cut: true, fraction: 0.78, hole: 26 })}\n`,
);
for (const [path, size, options] of [
	[resolve(publicDir, 'icon-512.png'), 512, { cut: true }],
	[resolve(publicDir, 'icon-192.png'), 192, { cut: true }],
	[resolve(publicDir, 'favicon-32.png'), 32, { cut: true, fraction: 0.78, hole: 26 }],
	[resolve(publicDir, 'favicon-16.png'), 16, { cut: true, fraction: 0.78, hole: 34 }],
	// iOS and Android cut these to their own shape, so they fill the whole square.
	[resolve(publicDir, 'apple-touch-icon.png'), 180, {}],
	[resolve(publicDir, 'icon-512-maskable.png'), 512, {}],
	[resolve(mobileDir, 'icon.png'), 1024, {}],
])
	await png(path, tile(options), size, { opaque: !options.cut });

// The two layers of the adaptive Android icon; the front one is also the picture of the splash screen.
await png(
	resolve(mobileDir, 'icon-foreground.png'),
	onClear(1024, 1024, centre(1024, 0.55, GLASS), GLASS_DEFS),
	1024,
);
await png(
	resolve(mobileDir, 'icon-background.png'),
	onClear(512, 512, '<rect width="512" height="512" fill="url(#ground)"/>', GROUND),
	1024,
	{ opaque: true },
);
// The mark of the preview card with room for its shadow, in the size it has there: the card renderer
// shrinks pictures without smoothing.
await png(
	resolve(root, 'apps/web/src/app/og-mark.png'),
	onClear(448, 384, `<g transform="translate(16 8)">${GLASS}</g>`, GLASS_DEFS),
	140,
);
// The head of every mail. The name beside the mark is set type and stays as it is in the picture.
const lockup = resolve(publicDir, 'email/manawg-lockup.png');
const name = { left: 100, top: 0, width: 356, height: 80 };
const mark = onClear(WIDTH, HEIGHT, GLASS, GLASS_DEFS);
await writeFile(
	lockup,
	await sharp(await readFile(lockup))
		.extract(name)
		.extend({ left: name.left, background: '#0000' })
		.composite([
			{
				input: await sharp(Buffer.from(mark), { density: 288 }).resize(96).toBuffer(),
				left: 0,
				top: 0,
			},
		])
		.png({ compressionLevel: 9 })
		.toBuffer(),
);
// Android masks a notification badge by its alpha channel, so it is the bare white mark on transparency.
const badgePath = resolve(publicDir, 'badge-96.png');
await png(badgePath, onClear(96, 96, centre(96, 0.8, plain(22))), 96);
// The Android app shows the same badge.
await copyFile(badgePath, resolve(mobileDir, 'notification-icon.png'));
process.stdout.write(
	'Generated the icons, the preview mark, the head of the mails and the notification badge.\n',
);
