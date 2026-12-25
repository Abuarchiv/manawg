/**
 * The e-mail shell, the sign-in page in a mail: a green head with the white mark and wordmark, the
 * title in Newsreader and one white engraving, then the white sheet with a quiet context line, 15 px
 * body, one engraved plate as button and a footer that names the reason for the mail. Every mail
 * is rendered as HTML and text, in light and dark.
 */

import { serverT } from '@/core/i18n/server-t';
import { DEFAULT_LOCALE, htmlLang, type Locale } from '@/shared/i18n/locale';
import { getAppUrl } from '@/shared/lib/app-url';
import { initials } from '@/shared/lib/initials';
import { legalUrl } from '@/shared/lib/landing-url';
import { memberFace } from '@/shared/lib/member-color';
import {
	BODY,
	GREEN,
	INK,
	lockupImage,
	MAIL_COLOR_SCHEME_META,
	MAIL_DARK_STYLE,
	MUTED,
	mailFontStyle,
	OWES,
	plateBackground,
	plateImage,
	SETTLED,
	SHEET,
	WHITE,
} from './dark-mode';

export const APP_ORIGIN = getAppUrl();

const SANS =
	"'Mona Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const SERIF = "Newsreader, Georgia, 'Times New Roman', serif";
// Long links and words break instead of pushing the sheet wider than the screen.
const WRAP = 'word-break:break-word;overflow-wrap:anywhere;';

type Tone = 'owes' | 'settled';

/** The engravings of the entry pages a mail can lead to; `house` where none belongs to the page. */
type MailPlate = 'house' | 'banquet' | 'messenger' | 'sphinx';

export type MailBlock =
	| { kind: 'paragraph'; text: string }
	| { kind: 'steps'; items: string[] }
	| {
			kind: 'rows';
			rows: Array<{
				label: string;
				detail?: string;
				value?: string;
				tone?: Tone;
				strong?: boolean;
				/** A person named in the label gets their face in front of the name; `order` as in `people`. */
				face?: { name: string; order: readonly string[] };
			}>;
	  }
	| { kind: 'code'; label: string; value: string }
	/** `order` is the flat's members in joining order, which decides the colour of each face. */
	| { kind: 'people'; names: string[]; caption: string; order?: readonly string[] }
	| { kind: 'amount'; label: string; value: string; tone: Tone };

export interface BrandMailSpec {
	/** Language of the shell (`lang`, footer and fallback text); the caller supplies the copy. */
	locale?: Locale;
	subject: string;
	preheader: string;
	/** Quiet line above the text for what the title does not say, e.g. the WG name. */
	eyebrow?: string;
	/** Right-aligned label in the head, e.g. a date; omitted when empty. */
	headLabel?: string;
	title: string;
	/** The engraving of the page the mail leads to. */
	plate?: MailPlate;
	blocks: MailBlock[];
	button?: { label: string; url: string };
	/** Quieter second action under the button, e.g. the way into the app. */
	secondaryButton?: { label: string; url: string };
	/** Link fallback shown under the button. */
	linkFallback?: string;
	/** Why the recipient gets this mail; always present in the footer. */
	footerNote: string;
	footerLinks?: Array<{ label: string; url: string }>;
}

export interface RenderedMail {
	subject: string;
	preheader: string;
	html: string;
	text: string;
}

function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

function toneColor(tone: Tone | undefined): string {
	if (tone === 'owes') return OWES;
	if (tone === 'settled') return SETTLED;
	return INK;
}

function face(name: string, order: readonly string[]): string {
	const { ground, ink } = memberFace(name, order);
	return `<span style="display:inline-block;width:20px;height:20px;margin:0 6px 0 0;border-radius:10px;background-color:${ground};font-size:10px;line-height:20px;font-weight:600;text-align:center;vertical-align:1px;color:${ink};">${escapeHtml(initials(name))}</span>`;
}

/** The label of a row; a person named in it comes with their face. */
function rowLabel(row: Extract<MailBlock, { kind: 'rows' }>['rows'][number]): string {
	const at = row.face ? row.label.indexOf(row.face.name) : -1;
	if (!row.face || at < 0) return escapeHtml(row.label);
	const { name, order } = row.face;
	return `${escapeHtml(row.label.slice(0, at))}${face(name, order)}${escapeHtml(row.label.slice(at))}`;
}

function renderBlock(block: MailBlock): string {
	switch (block.kind) {
		case 'paragraph':
			return `<tr><td style="padding:0 0 18px 0;${WRAP}font-family:${SANS};font-size:15px;line-height:1.6;color:${BODY};">${escapeHtml(block.text)}</td></tr>`;
		case 'steps':
			return `<tr><td style="padding:0 0 14px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${block.items
				.map(
					(item) =>
						`<tr><td style="padding:0 0 10px 0;${WRAP}font-family:${SANS};font-size:15px;line-height:1.55;color:${INK};">${escapeHtml(item)}</td></tr>`,
				)
				.join('')}</table></td></tr>`;
		case 'rows':
			return `<tr><td style="padding:0 0 18px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${block.rows
				.map((row) => {
					const size = row.strong ? 17 : 15;
					const detail = row.detail
						? `<span style="display:block;font-size:13px;line-height:1.5;color:${MUTED};">${escapeHtml(row.detail)}</span>`
						: '';
					const value =
						row.value === undefined
							? ''
							: `<td align="right" valign="top" style="padding:7px 0 7px 16px;font-family:${SANS};font-weight:600;font-size:${size}px;line-height:1.5;color:${toneColor(row.tone)};white-space:nowrap;">${escapeHtml(row.value)}</td>`;
					return `<tr><td valign="top" style="padding:7px 0;${WRAP}font-family:${SANS};font-weight:${row.strong ? 600 : 400};font-size:${size}px;line-height:1.5;color:${INK};">${rowLabel(row)}${detail}</td>${value}</tr>`;
				})
				.join('')}</table></td></tr>`;
		case 'code':
			return `<tr><td style="padding:0 0 24px 0;"><div style="font-family:${SANS};font-size:14px;line-height:1.4;color:${MUTED};padding-bottom:6px;">${escapeHtml(block.label)}</div><div style="font-family:${SANS};font-weight:600;font-size:36px;line-height:1.2;letter-spacing:0.1em;color:${INK};">${escapeHtml(block.value)}</div></td></tr>`;
		case 'people': {
			const faces = block.names
				.slice(0, 5)
				.map((name) => {
					const { ground, ink } = memberFace(name, block.order ?? block.names);
					return `<td width="40" height="40" align="center" valign="middle" bgcolor="${ground}" style="width:40px;height:40px;border-radius:20px;background-color:${ground};font-family:${SANS};font-weight:600;font-size:15px;line-height:40px;color:${ink};">${escapeHtml(initials(name))}</td><td width="8" style="width:8px;font-size:0;line-height:0;">&nbsp;</td>`;
				})
				.join('');
			return `<tr><td style="padding:0 0 22px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${faces}</tr></table><div style="padding-top:12px;font-family:${SANS};font-size:15px;line-height:1.5;color:${BODY};">${escapeHtml(block.caption)}</div></td></tr>`;
		}
		case 'amount': {
			const color = toneColor(block.tone);
			return `<tr><td style="padding:0 0 14px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle" style="font-family:${SANS};font-weight:500;font-size:15px;line-height:1.4;color:${color};">${escapeHtml(block.label)}</td><td align="right" valign="middle" style="font-family:${SANS};font-weight:700;font-size:24px;line-height:1.2;color:${color};white-space:nowrap;">${escapeHtml(block.value)}</td></tr></table></td></tr>`;
		}
	}
}

function blockText(block: MailBlock): string[] {
	switch (block.kind) {
		case 'paragraph':
			return [block.text, ''];
		case 'steps':
			return [...block.items.map((item, index) => `${index + 1}. ${item}`), ''];
		case 'rows':
			return [
				...block.rows.map((row) =>
					[row.label, row.detail ? `(${row.detail})` : '', row.value ?? '']
						.filter(Boolean)
						.join(' '),
				),
				'',
			];
		case 'code':
			return [`${block.label}: ${block.value}`, ''];
		case 'people':
			return [block.caption, ''];
		case 'amount':
			return [`${block.label}: ${block.value}`, ''];
	}
}

/** The green head up to the sheet: lockup, title, engraving. `title` and `label` are HTML. */
function mailHead(input: {
	title: string;
	label?: string;
	plate: string;
	/** Font size of the title in px; 36 when absent. */
	size?: number;
}): string {
	const right = input.label
		? `<td align="right" valign="middle" style="font-family:${SANS};font-size:14px;line-height:1;font-weight:600;color:${WHITE};white-space:nowrap;">${input.label}</td>`
		: '';
	const cell = (padding: string, content: string) =>
		`<tr><td bgcolor="${GREEN}" style="background-color:${GREEN};padding:${padding};">${content}</td></tr>`;
	return `${cell(
		'24px 28px 0 28px',
		`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle">${lockupImage()}</td>${right}</tr></table>`,
	)}
${cell('32px 28px 0 28px', `<h1 style="margin:0;${WRAP}font-family:${SERIF};font-weight:400;font-size:${input.size ?? 36}px;line-height:1.08;color:${WHITE};">${input.title}</h1>`)}
<tr><td bgcolor="${GREEN}" style="background-color:${GREEN};padding:20px 0 0 0;font-size:0;line-height:0;">${plateImage(input.plate)}</td></tr>`;
}

/** The engraved plate: scooped corners over solid green. `label` is HTML. */
function mailButton(input: { url: string; label: string }): string {
	return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${GREEN}" style="background-color:${GREEN};background:${plateBackground(SHEET)};"><a href="${input.url}" style="display:inline-block;padding:16px 34px;font-family:${SANS};font-size:16px;line-height:20px;font-weight:600;color:${WHITE};text-decoration:none;">${input.label}</a></td></tr></table>`;
}

type ShellT = ReturnType<typeof serverT<'mail'>>;

/** Imprint and privacy links of the operator; none when the instance has no legal pages configured. */
function legalFooterLinks(t: ShellT, locale: Locale): { label: string; url: string }[] {
	const imprint = legalUrl('/impressum', locale);
	const privacy = legalUrl('/datenschutz', locale);
	return [
		...(imprint ? [{ label: t('shell.legalNotice'), url: imprint }] : []),
		...(privacy ? [{ label: t('shell.privacy'), url: privacy }] : []),
	];
}

function footer(spec: BrandMailSpec, t: ShellT, locale: Locale): string {
	const link = `style="color:${MUTED};text-decoration:underline;"`;
	const anchors = [...(spec.footerLinks ?? []), ...legalFooterLinks(t, locale)].map(
		(entry) => `<a href="${escapeHtml(entry.url)}" ${link}>${escapeHtml(entry.label)}</a>`,
	);
	const host = `<a href="${escapeHtml(APP_ORIGIN)}" ${link}>${escapeHtml(APP_ORIGIN.replace(/^https?:\/\//, ''))}</a>`;
	const line = [host, ...anchors].join(' &nbsp; ');
	return `<tr><td style="padding:16px 0 0 0;"><div style="font-family:${SANS};font-size:12px;line-height:1.55;color:${MUTED};">${escapeHtml(spec.footerNote)}</div><div style="padding-top:6px;font-family:${SANS};font-size:12px;line-height:1.55;color:${MUTED};">${line}</div></td></tr>`;
}

function buttons(spec: BrandMailSpec, t: ShellT): string {
	if (!spec.button) return '';
	const fallback = spec.linkFallback
		? `<tr><td style="padding:14px 0 0 0;${WRAP}font-family:${SANS};font-size:12px;line-height:1.6;color:${MUTED};">${escapeHtml(t('shell.linkFallback', { url: spec.linkFallback }))}</td></tr>`
		: '';
	const secondary = spec.secondaryButton
		? `<tr><td style="padding:18px 0 0 0;"><a href="${escapeHtml(spec.secondaryButton.url)}" style="font-family:${SANS};font-size:15px;line-height:1.4;font-weight:600;color:${INK};text-decoration:underline;">${escapeHtml(spec.secondaryButton.label)}</a></td></tr>`
		: '';
	const main = mailButton({
		url: escapeHtml(spec.button.url),
		label: escapeHtml(spec.button.label),
	});
	return `<tr><td style="padding:6px 0 0 0;">${main}</td></tr>${secondary}${fallback}`;
}

export function renderBrandMail(spec: BrandMailSpec): RenderedMail {
	const locale = spec.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	const eyebrow = !spec.eyebrow
		? ''
		: `<tr><td style="padding:0 0 12px 0;${WRAP}font-family:${SANS};font-size:14px;line-height:1.4;font-weight:600;color:${MUTED};">${escapeHtml(spec.eyebrow)}</td></tr>`;
	const html = `<!DOCTYPE html>
<html lang="${htmlLang(locale)}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${MAIL_COLOR_SCHEME_META}
<title>${escapeHtml(spec.subject)}</title>
${mailFontStyle()}
${MAIL_DARK_STYLE}
</head>
<body style="margin:0;padding:0;background-color:${SHEET};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">${escapeHtml(spec.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${SHEET}" style="background-color:${SHEET};">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${GREEN}" style="width:100%;max-width:600px;background-color:${GREEN};border-collapse:separate;">
${mailHead({
	title: escapeHtml(spec.title),
	size: Math.max(...spec.title.split(/\s+/).map((word) => word.length)) > 12 ? 28 : 36,
	...(spec.headLabel ? { label: escapeHtml(spec.headLabel) } : {}),
	plate: spec.plate ?? 'house',
})}
<tr><td bgcolor="${SHEET}" style="background-color:${SHEET};border-radius:28px 28px 0 0;padding:32px 28px 28px 28px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout:fixed;">
${eyebrow}
${spec.blocks.map(renderBlock).join('\n')}
${buttons(spec, t)}
${footer(spec, t, locale)}
</table></td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
	const text = [
		spec.eyebrow ? `ManaWG · ${spec.eyebrow}` : 'ManaWG',
		'',
		spec.title,
		'',
		...spec.blocks.flatMap(blockText),
		...(spec.button ? [`${spec.button.label}: ${spec.button.url}`, ''] : []),
		...(spec.secondaryButton
			? [`${spec.secondaryButton.label}: ${spec.secondaryButton.url}`, '']
			: []),
		spec.footerNote,
		...(spec.footerLinks ?? []).map((entry) => `${entry.label}: ${entry.url}`),
	].join('\n');
	return { subject: spec.subject, preheader: spec.preheader, html, text };
}
