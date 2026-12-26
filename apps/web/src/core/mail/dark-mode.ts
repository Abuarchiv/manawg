/**
 * Colours of every ManaWG mail and its dark mode (sheet #0F0F10; the green of the head and of the
 * button stays as it is). The inline styles stay the light design, so clients without
 * `prefers-color-scheme` show it unchanged; this block recolours them by attribute selector.
 * `supabase/templates/*.html` carry the same block (checked in templates.test.ts).
 */

import { getAppUrl } from '@/shared/lib/app-url';

export const MAIL_COLOR_SCHEME_META =
	'<meta name="color-scheme" content="light dark">\n<meta name="supported-color-schemes" content="light dark">';

// The green ground and the plate on it never change; the rest are the app's tokens of the sheet.
export const GREEN = '#0A6938';
export const WHITE = '#FFFFFF';
export const SHEET = '#FFFFFF';
export const INK = '#17181A';
export const BODY = '#404040';
export const MUTED = '#66686B';
// --destructive-text and --settled
export const OWES = '#B32A19';
export const SETTLED = '#17784A';

const DARK_SHEET = '#0F0F10';

const rgba = (hex: string, alpha: number) =>
	`rgba(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(',')},${alpha})`;

/**
 * The engraved plate of the website at rest as background layers over solid green: four scooped
 * corners in the colour of the sheet. A mail cannot hover, so the line that the website draws
 * inside the plate when it is touched is left out. Clients that ignore gradients (Outlook) keep
 * the square green button.
 */
export function plateBackground(sheet: string): string {
	return (
		[
			['left top', '0 0'],
			['right top', '100% 0'],
			['left bottom', '0 100%'],
			['right bottom', '100% 100%'],
		] as const
	)
		.map(
			([side, centre]) =>
				`radial-gradient(circle at ${centre},${sheet} 9.5px,${rgba(sheet, 0)} 10.5px) ${side}/11px 11px no-repeat`,
		)
		.concat(GREEN)
		.join(',');
}

// Owed and settled get lighter hues so they keep 4.5:1 on the dark sheet.
export const MAIL_DARK_STYLE = `<style>
:root{color-scheme:light dark;supported-color-schemes:light dark;}
@media (prefers-color-scheme: dark){
body,[bgcolor="${SHEET}"]{background-color:${DARK_SHEET}!important;}
[style*="radial-gradient"]{background:${plateBackground(DARK_SHEET)}!important;}
[style*="color:${INK}"]{color:#F6F5F2!important;}
[style*="color:${BODY}"]{color:#D4D4D4!important;}
[style*="color:${MUTED}"]{color:#A4A5A8!important;}
[style*="color:${OWES}"]{color:#FF9C8D!important;}
[style*="color:${SETTLED}"]{color:#63D29A!important;}
}
</style>`;

const MONA_SANS_LATIN_EXT =
	'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF';

/** Mona Sans (two files, Latin and Latin Extended) from `origin`, which is empty for the app's own pages. */
export function monaSansFaces(origin: string): string {
	return `@font-face{font-family:'Mona Sans';font-style:normal;font-weight:200 900;src:url(${origin}/email/mona-sans-latin.woff2) format('woff2');}
@font-face{font-family:'Mona Sans';font-style:normal;font-weight:200 900;src:url(${origin}/email/mona-sans-latin-ext.woff2) format('woff2');unicode-range:${MONA_SANS_LATIN_EXT};}`;
}

/** Mona Sans and Newsreader from the app's own origin, for the clients that load fonts; the others fall back to the system faces. */
export function mailFontStyle(): string {
	return `<style>
${monaSansFaces(getAppUrl())}
@font-face{font-family:'Newsreader';font-style:normal;font-weight:400;src:url(${getAppUrl()}/email/newsreader-latin.woff2) format('woff2');}
</style>`;
}

/** Mark and wordmark in white, a picture so that the wordmark is set in Mona Sans in every client. */
export function lockupImage(): string {
	return `<img src="${getAppUrl()}/email/manawg-lockup.png" width="114" height="20" alt="ManaWG" style="display:block;width:114px;height:20px;border:0;font-family:'Mona Sans',Arial,sans-serif;font-size:18px;font-weight:700;line-height:20px;color:${WHITE};">`;
}

/** An engraving of the entry pages: white lines on a transparent ground, 600 by 120. */
export function plateImage(plate: string): string {
	return `<img src="${getAppUrl()}/email/plate-${plate}.png" width="600" height="120" alt="" style="display:block;width:100%;max-width:600px;height:auto;border:0;">`;
}
