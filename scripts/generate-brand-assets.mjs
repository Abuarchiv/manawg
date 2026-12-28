// Draws every raster and vector icon from the mark of the Icon Composer document
// (apps/mobile/assets/AppIcon.icon). iOS lights that document itself. Everywhere else the light is
// part of the picture, so the edges and the shadow below follow what Icon Composer renders.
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

const markPath = resolve(mobileDir, 'AppIcon.icon/Assets/mark.svg');
const source = await readFile(markPath, 'utf8');
/** Each drop has its own light: white above, brand green shining through below. */
const [, LIGHT, DROPS] = /<defs>(.+)<\/defs>\s*<g [^>]+>(.+)<\/g>/s.exec(source) ?? [];
if (!LIGHT || !DROPS) throw new Error('No mark in the Icon Composer document');
const MARK = [...DROPS.matchAll(/"url\(#drop\)"[^>]* d="([^"]+)"/g)].map(([, d]) => d).join('');

// In the dark icon style of iOS the ground is near black and the colour moves into the mark.
const darkDrop = [
	[0, '#8bf5bd'],
	[0.5, '#48e093'],
	[1, '#1db066'],
].map(([offset, color]) => `<stop offset="${offset}" stop-color="${color}"/>`);
await writeFile(
	markPath.replace('mark.svg', 'mark-dark.svg'),
	source
		.replace(
			/(<linearGradient id="drop"[^>]*>).+?(?=<\/linearGradient>)/s,
			`$1${darkDrop.join('')}`,
		)
		.replaceAll('#97e6b9', '#1db066')
		.replace('fill="url(#arm)"', 'fill="url(#arm)" opacity=".45"'),
);

const WIDTH = 416;
const HEIGHT = 346;

const down = (id, from, to, stops) =>
	`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${from}" x2="0" y2="${to}">${stops.map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}"${opacity < 1 ? ` stop-opacity="${opacity}"` : ''}/>`).join('')}</linearGradient>`;

const GLASS_DEFS = `${LIGHT}<path id="m" fill-rule="evenodd" d="${MARK}"/>${down('edge', 10, 330, [
	[0, '#fff'],
	[1, '#b4ffd6'],
])}<clipPath id="above"><use href="#m" y="1.7" clip-rule="evenodd"/></clipPath><clipPath id="below"><use href="#m" y="-1.7" clip-rule="evenodd"/></clipPath><filter id="soft" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="8"/></filter>`;

/** The mark as white glass: shadow, dark sides, light upper and lower edge, lit drops. */
const GLASS = `<use href="#m" y="11" fill="#002a10" opacity=".42" filter="url(#soft)"/><g fill="#003d10" opacity=".85"><use href="#m" x="-1.7"/><use href="#m" x="1.7"/></g><use href="#m" fill="url(#edge)"/><g clip-path="url(#above)"><g clip-path="url(#below)">${DROPS}</g></g>`;

/** Below 40 px the edges are finer than a pixel, and a wider aperture stays readable. */
const small = (hole, drops) =>
	`<mask id="hole" maskUnits="userSpaceOnUse" x="-4" y="0" width="${WIDTH + 8}" height="${HEIGHT}"><rect x="-4" width="${WIDTH + 8}" height="${HEIGHT}" fill="#fff"/><circle cx="207" cy="175" r="${hole}"/></mask><g mask="url(#hole)">${drops}</g>`;
const plain = (hole) => small(hole, `<path d="${MARK}" fill-rule="evenodd" fill="#fff"/>`);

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
function tile({ fraction = 0.74, hole, cut = false }) {
	const lit = cut && !hole;
	const rim = `${down('rim', 0, 512, [
		[0, '#8ff0ba', 0.95],
		[0.14, '#8ff0ba', 0.2],
		[0.86, '#8ff0ba', 0.14],
		[1, '#8ff0ba', 0.6],
	])}<clipPath id="tile"><path d="${TILE}"/></clipPath><filter id="glow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>`;
	const edge = `<g clip-path="url(#tile)" fill="none" stroke="url(#rim)"><path d="${TILE}" stroke-width="14" opacity=".55" filter="url(#glow)"/><path d="${TILE}" stroke-width="5"/></g>`;
	const ground = cut
		? `<path d="${TILE}" fill="url(#ground)"/>${lit ? edge : ''}`
		: '<rect width="512" height="512" fill="url(#ground)"/>';
	const defs = `${GROUND}${lit ? rim : ''}${hole ? LIGHT : GLASS_DEFS}`;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><title>ManaWG</title><defs>${defs}</defs>${ground}${centre(512, fraction, hole ? small(hole, DROPS) : GLASS)}</svg>`;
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
	`${tile({ cut: true, fraction: 0.84, hole: 26 })}\n`,
);
for (const [path, size, options] of [
	[resolve(publicDir, 'icon-512.png'), 512, { cut: true }],
	[resolve(publicDir, 'icon-192.png'), 192, { cut: true }],
	[resolve(publicDir, 'favicon-32.png'), 32, { cut: true, fraction: 0.84, hole: 26 }],
	[resolve(publicDir, 'favicon-16.png'), 16, { cut: true, fraction: 0.86, hole: 34 }],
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
// Android colours this one itself when the home screen uses themed icons.
await png(
	resolve(mobileDir, 'icon-monochrome.png'),
	onClear(1024, 1024, centre(1024, 0.55, plain(22))),
	1024,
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
