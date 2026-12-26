import 'server-only';
import { readFile } from 'node:fs/promises';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, type PDFFont, type PDFPage, rgb, setCharacterSpacing } from 'pdf-lib';
import type { Locale } from '@/shared/i18n/locale';
import { MARK_HEIGHT, MARK_PATH, MARK_WIDTH } from '@/shared/lib/brand-mark-outline';
import { initials } from '@/shared/lib/initials';
import { memberFace } from '@/shared/lib/member-color';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
export const MARGIN = 48;
export const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const BOTTOM = MARGIN + 14;

/** The print view is set in CSS pixels; one pixel is this many points on the page. */
export const PX = 0.75;

const hex = (value: string) =>
	rgb(
		...([1, 3, 5].map((at) => Number.parseInt(value.slice(at, at + 2), 16) / 255) as [
			number,
			number,
			number,
		]),
	);

/** The colours of `--foreground`, `--muted-foreground`, `--border`, `--settled` and `--destructive-text`. */
export const INK = hex('#17181a');
export const MUTED = hex('#66686b');
const RULE = hex('#e8e7e3');
export const ROW_RULE = hex('#f1f1ee');
export const SETTLED = hex('#17784a');
export const OWES = hex('#b32a19');

// Static cuts: the variable app font embeds badly in PDF. Mona Sans has no Cyrillic or Greek, so names
// in those scripts are set in the small Inter subset. The URL form lets the file tracer ship them.
const fontFiles = {
	regular: new URL('../../../shared/fonts/mona-sans-pdf-regular.ttf', import.meta.url),
	bold: new URL('../../../shared/fonts/mona-sans-pdf-semibold.ttf', import.meta.url),
	fallback: new URL('../../../shared/fonts/inter-pdf-fallback.ttf', import.meta.url),
};
let fontBytes: Promise<Buffer[]> | undefined;
function loadFonts(): Promise<Buffer[]> {
	fontBytes ??= Promise.all(Object.values(fontFiles).map((file) => readFile(file))).catch(
		(error: unknown) => {
			fontBytes = undefined;
			throw error;
		},
	);
	return fontBytes;
}

const EMOJI = /\p{Extended_Pictographic}|\u200d|\ufe0e|\ufe0f|[\u{1f3fb}-\u{1f3ff}]/gu;

/**
 * Maps text to what the embedded fonts can draw: whitespace variants become a plain space, emoji are
 * dropped, a character neither font has becomes its base letter (ӂ to ж), otherwise `?`.
 * Text that is only emoji becomes a single `?`, so a name drawn through it never disappears.
 */
function makeSafe(fonts: readonly PDFFont[]): (text: string) => string {
	const known = new Set(fonts.flatMap((font) => font.getCharacterSet()));
	return (text) => {
		const cleaned = text
			.replace(EMOJI, '')
			.replace(/[\s  ]+/g, ' ')
			.trim();
		if (cleaned === '') return text.trim() === '' ? '' : '?';
		return Array.from(cleaned, (char) => {
			if (known.has(char.codePointAt(0) ?? -1)) return char;
			const base = char.normalize('NFD').charAt(0);
			return base && known.has(base.codePointAt(0) ?? -1) ? base : '?';
		}).join('');
	};
}

export interface Sheet {
	doc: PDFDocument;
	font: PDFFont;
	bold: PDFFont;
	/** Draws the letters Mona Sans does not have. */
	fallback: PDFFont;
	/** The code points Mona Sans has, and the ones only the fallback has. */
	known: ReadonlySet<number>;
	knownFallback: ReadonlySet<number>;
	safe: (text: string) => string;
	page: PDFPage;
	y: number;
	locale: Locale;
	/** Width of one character at size 1 per cut; measuring whole strings is slow. */
	widths: Map<string, number>;
	/** The names of the flat in the order they joined, which gives every face its colour. */
	people: readonly string[];
}

interface Run {
	font: PDFFont;
	/** Which cut the widths in `Sheet.widths` belong to. */
	cut: 'r' | 'b' | 'f';
	text: string;
}

/**
 * `value` cut into pieces that each are drawn in one font: Mona Sans, or the fallback for the
 * letters it lacks. A character both have (space, hyphen) stays in the font before it, so a name
 * in Cyrillic is one piece.
 */
function runs(sheet: Sheet, value: string, bold: boolean): Run[] {
	const pieces: Run[] = [];
	for (const char of value) {
		const code = char.codePointAt(0) ?? -1;
		const last = pieces.at(-1);
		const main: Run = { font: bold ? sheet.bold : sheet.font, cut: bold ? 'b' : 'r', text: char };
		const fallback: Run = { font: sheet.fallback, cut: 'f', text: char };
		const stays =
			last && (last.cut === 'f' ? sheet.knownFallback.has(code) : sheet.known.has(code));
		if (last && stays) last.text += char;
		else pieces.push(sheet.known.has(code) ? main : fallback);
	}
	return pieces;
}

/** Text width as the sum of its characters; kerning is ignored. */
function width(sheet: Sheet, text: string, size: number, bold = false, tracking = 0): number {
	let sum = 0;
	for (const run of runs(sheet, text, bold)) {
		for (const char of run.text) {
			const key = `${run.cut}${char}`;
			let unit = sheet.widths.get(key);
			if (unit === undefined) {
				unit = run.font.widthOfTextAtSize(char, 1);
				sheet.widths.set(key, unit);
			}
			sum += unit + tracking;
		}
	}
	return sum * size;
}

/** Starts a new page when fewer than `height` points are left; true when it did. */
export function ensure(sheet: Sheet, height: number): boolean {
	if (sheet.y - height >= BOTTOM) return false;
	sheet.page = sheet.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
	sheet.y = PAGE_HEIGHT - MARGIN;
	return true;
}

interface TextStyle {
	size?: number;
	color?: ReturnType<typeof rgb>;
	/** The text ends at `x` instead of starting there. */
	right?: boolean;
	/** The text is centred on `x`. */
	center?: boolean;
	bold?: boolean;
	/** Space added after every character, in em; titles and sums are set a little closer. */
	tracking?: number;
}

/** The slightly tightened cut of titles and sums (`font-cut`). */
export const CUT = { bold: true, tracking: -0.03 } as const;

/** Draws `value` with its baseline at `baseline`. */
export function textAt(
	sheet: Sheet,
	value: string,
	x: number,
	baseline: number,
	style: TextStyle = {},
): void {
	const size = style.size ?? 9.5;
	const bold = style.bold === true;
	const tracking = style.tracking ?? 0;
	const safe = sheet.safe(value);
	const total = width(sheet, safe, size, bold, tracking);
	let left = style.center ? x - total / 2 : style.right ? x - total : x;
	if (tracking) sheet.page.pushOperators(setCharacterSpacing(tracking * size));
	for (const run of runs(sheet, safe, bold)) {
		sheet.page.drawText(run.text, {
			x: left,
			y: baseline,
			size,
			font: run.font,
			color: style.color ?? INK,
		});
		left += width(sheet, run.text, size, bold, tracking);
	}
	if (tracking) sheet.page.pushOperators(setCharacterSpacing(0));
}

/** Draws `value` in the line whose top is the cursor; its baseline sits one `size` below. */
export function text(sheet: Sheet, value: string, x: number, style: TextStyle = {}): void {
	textAt(sheet, value, x, sheet.y - (style.size ?? 9.5), style);
}

/** `value` shortened with an ellipsis until it fits `max` points. */
export function fit(sheet: Sheet, value: string, max: number, size: number, bold = false): string {
	const safe = sheet.safe(value);
	if (width(sheet, safe, size, bold) <= max + 0.01) return safe;
	const chars = Array.from(safe);
	while (chars.length > 1 && width(sheet, `${chars.join('')}…`, size, bold) > max) chars.pop();
	return `${chars.join('').trimEnd()}…`;
}

/** The text width in points. */
export function measure(sheet: Sheet, value: string, size: number, bold = false): number {
	return width(sheet, sheet.safe(value), size, bold);
}

/** `value` set at the largest size up to `size` at which it fits `max` points. */
export function shrink(
	sheet: Sheet,
	value: string,
	max: number,
	size: number,
	bold = false,
): number {
	return Math.max(8, Math.min(size, (size * max) / Math.max(1, measure(sheet, value, size, bold))));
}

/** `value` broken into lines of at most `max` points; a word wider than a line is shortened. */
export function wrap(sheet: Sheet, value: string, max: number, size: number): string[] {
	const lines: string[] = [];
	let line = '';
	for (const word of sheet.safe(value).split(' ')) {
		const next = line ? `${line} ${word}` : word;
		if (line && width(sheet, next, size) > max) {
			lines.push(line);
			line = word;
		} else {
			line = next;
		}
	}
	if (line) lines.push(line);
	return lines.map((entry) => fit(sheet, entry, max, size));
}

export function paragraph(sheet: Sheet, value: string, size = 9, color = MUTED): void {
	for (const line of wrap(sheet, value, CONTENT_WIDTH, size)) {
		ensure(sheet, size * 1.625);
		text(sheet, line, MARGIN, { size, color });
		sheet.y -= size * 1.625;
	}
}

export function rule(sheet: Sheet, color = RULE, thickness = 0.5): void {
	sheet.page.drawLine({
		start: { x: MARGIN, y: sheet.y },
		end: { x: MARGIN + CONTENT_WIDTH, y: sheet.y },
		thickness,
		color,
	});
}

/** A vertical rule from the cursor down by `height`. */
export function divider(sheet: Sheet, x: number, height: number): void {
	sheet.page.drawLine({
		start: { x, y: sheet.y },
		end: { x, y: sheet.y - height },
		thickness: 0.75,
		color: RULE,
	});
}

/** A section title; `aside` is the quiet remark at its right end. */
export function heading(sheet: Sheet, title: string, aside?: string): void {
	ensure(sheet, 110);
	const size = 22 * PX;
	text(sheet, title, MARGIN, { size, ...CUT });
	if (aside) {
		text(sheet, aside, MARGIN + CONTENT_WIDTH, { size: 9, color: MUTED, right: true });
	}
	sheet.y -= size * 1.2 + 9;
}

export interface Column {
	label: string;
	x: number;
	right?: boolean;
}

export function tableHead(sheet: Sheet, columns: readonly Column[]): void {
	for (const column of columns) {
		text(sheet, column.label, column.x, { size: 9, color: MUTED, right: column.right === true });
	}
	sheet.y -= 9 * 1.5 + 6;
	rule(sheet, INK, 0.75);
}

/** The eight-circle mark, `widthPt` wide, with its top left corner at the cursor. */
export function drawMark(sheet: Sheet, x: number, widthPt: number): void {
	sheet.page.drawSvgPath(MARK_PATH, {
		x,
		y: sheet.y,
		scale: widthPt / MARK_WIDTH,
		color: INK,
	});
}

/** Height of the mark at `widthPt` wide. */
export const markHeight = (widthPt: number) => (widthPt * MARK_HEIGHT) / MARK_WIDTH;

/** A person as a coloured face with two letters, `size` pixels wide, its left edge at `x`, centred on `centerY`. */
export function drawFace(
	sheet: Sheet,
	name: string,
	x: number,
	centerY: number,
	size: number,
): void {
	const { ground, ink } = memberFace(name, sheet.people);
	const radius = (size * PX) / 2;
	sheet.page.drawCircle({ x: x + radius, y: centerY, size: radius, color: hex(ground) });
	const letters = Math.max(11, Math.round(size * 0.4)) * PX;
	textAt(sheet, initials(name), x + radius, centerY - letters * 0.36, {
		size: letters,
		color: hex(ink),
		center: true,
		...CUT,
	});
}

/** A first A4 page with the fonts embedded; `y` starts at the top margin. */
export async function createSheet(locale: Locale, people: readonly string[] = []): Promise<Sheet> {
	const doc = await PDFDocument.create();
	doc.registerFontkit(fontkit);
	const [regular, semibold, fallback] = await Promise.all(
		(await loadFonts()).map((bytes) => doc.embedFont(bytes, { subset: true })),
	);
	if (!regular || !semibold || !fallback) throw new Error('statement fonts did not load');
	return {
		doc,
		font: regular,
		bold: semibold,
		fallback,
		known: new Set(regular.getCharacterSet()),
		knownFallback: new Set(fallback.getCharacterSet()),
		safe: makeSafe([regular, fallback]),
		page: doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]),
		y: PAGE_HEIGHT - MARGIN,
		locale,
		widths: new Map(),
		people,
	};
}

/** Writes "n / total" at the bottom right of every page. */
export function drawPageNumbers(sheet: Sheet): void {
	const pages = sheet.doc.getPages();
	pages.forEach((page, index) => {
		const label = `${index + 1} / ${pages.length}`;
		const size = 8;
		page.drawText(label, {
			x: PAGE_WIDTH - MARGIN - width(sheet, label, size),
			y: MARGIN - 8,
			size,
			font: sheet.font,
			color: MUTED,
		});
	});
}
