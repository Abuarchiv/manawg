import 'server-only';
import type { serverT } from '@/core/i18n/server-t';
import { formatEuroCents } from '@/core/utils/money';
import { drawFace, fit, measure, PX, type Sheet, textAt } from './statement-pdf-sheet';

export type DocumentT = ReturnType<typeof serverT<'statement'>>;

/** Line height of the print view's text: 1.5 of the size. */
export const line = (size: number) => size * 1.5;
/** Baseline that centres a line of `size` in a box of height `box` whose top is at `top`. */
export const centred = (top: number, box: number, size: number) => top - box / 2 - size * 0.385;

export const NAME = 14 * PX;
export const SMALL = 12 * PX;
export const AMOUNT = 13 * PX;
export const FACE = 20;
export const FACE_PT = FACE * PX;
export const FACE_GAP = 8 * PX;
export const ROW_PAD = 8 * PX;
/** The space between two sections. */
export const SECTION = 24 * PX;
export const money = (cents: number, sheet: Sheet, currency = 'EUR') =>
	formatEuroCents(cents, currency, { locale: sheet.locale });
/** The app writes a debt with the real minus sign. */
export const balance = (cents: number, currency: string, sheet: Sheet) =>
	formatEuroCents(cents, currency, { signed: true, locale: sheet.locale }).replace('-', '−');

/** A face and the name beside it, the face's left edge at `x`; returns where the name ends. */
export function person(
	sheet: Sheet,
	name: string,
	x: number,
	centerY: number,
	max: number,
	size = NAME,
): number {
	drawFace(sheet, name, x, centerY, FACE);
	const label = fit(sheet, name, max - FACE_PT - FACE_GAP, size);
	textAt(sheet, label, x + FACE_PT + FACE_GAP, centred(centerY, 0, size), { size });
	return x + FACE_PT + FACE_GAP + measure(sheet, label, size);
}
