// The colour of a person, free of React so that mails can use it too.

// A colour per person is what lets flatmates tell each other apart at a glance in chat,
// noticeboard and balances. Keyed on the name so every avatar of a person matches.
export const GROUNDS = [
	'#ff86b6',
	'#ff6f52',
	'#67b4ff',
	'#f7d95c',
	'#a98dff',
	'#ff9a3c',
	'#35cdb3',
	'#dfab62',
] as const;

function hashCode(s: string): number {
	let h = 0;
	for (let i = 0; i < s.length; i++) {
		h = (h << 5) - h + s.charCodeAt(i);
		h |= 0;
	}
	return Math.abs(h);
}

// Runs in the frame around every page, where a broken name must not take the whole flat down.
export const personKey = (name: string) => hashCode(String(name).trim().toLocaleLowerCase('de-DE'));

/**
 * CSS variables that give everybody in a flat a colour of their own. In the order they joined, so
 * a new flatmate never changes the colour of the others.
 */
export function memberColors(names: readonly string[]): Record<`--person-${string}`, string> {
	const colors: Record<`--person-${string}`, string> = {};
	const free = new Set<number>(GROUNDS.keys());
	for (const key of new Set(names.map(personKey))) {
		if (free.size === 0) for (const index of GROUNDS.keys()) free.add(index);
		let index = key % GROUNDS.length;
		while (!free.has(index)) index = (index + 1) % GROUNDS.length;
		free.delete(index);
		colors[`--person-${key}`] = GROUNDS[index] as string;
	}
	return colors;
}

const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16) / 255;
const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** `oklch(from <ground> 0.25 0.07 h)` of the dark letter on a ground, as a hex colour. */
function memberInk(ground: string): string {
	const [r, g, b] = [1, 3, 5].map((at) => toLinear(channel(ground, at))) as [
		number,
		number,
		number,
	];
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	const hue = Math.atan2(bb, a);
	const encode = (chroma: number) => {
		const L = 0.25;
		const lp = L + 0.3963377774 * chroma * Math.cos(hue) + 0.2158037573 * chroma * Math.sin(hue);
		const mp = L - 0.1055613458 * chroma * Math.cos(hue) - 0.0638541728 * chroma * Math.sin(hue);
		const sp = L - 0.0894841775 * chroma * Math.cos(hue) - 1.291485548 * chroma * Math.sin(hue);
		const [lc, mc, sc] = [lp ** 3, mp ** 3, sp ** 3];
		return [
			4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc,
			-1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc,
			-0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc,
		] as const;
	};
	const inGamut = (rgb: readonly number[]) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
	let chroma = 0.07;
	while (chroma > 0 && !inGamut(encode(chroma))) chroma -= 0.002;
	return `#${encode(Math.max(chroma, 0))
		.map((v) =>
			Math.round(Math.min(1, Math.max(0, fromLinear(v))) * 255)
				.toString(16)
				.padStart(2, '0'),
		)
		.join('')}`;
}

/**
 * Ground and letter colour of one member in a mail, the same as `MemberAvatar`. `order` is the
 * flat's members in the order they joined, which decides the ground the way `memberColors` does.
 */
export function memberFace(name: string, order: readonly string[] = [name]) {
	const key = personKey(name);
	const ground =
		memberColors(order)[`--person-${key}`] ?? (GROUNDS[key % GROUNDS.length] as string);
	return { ground, ink: memberInk(ground) };
}
