/**
 * The e-mail shell: 600 px wide, mark and wordmark on a yellow head, a quiet context line, one
 * large title, 15 px body, one black button (yellow in dark mode) and a footer that names the
 * reason for the mail. Every mail is rendered as HTML and text, in light and dark.
 */

import { serverT } from '@/core/i18n/server-t';
import { DEFAULT_LOCALE, htmlLang, type Locale } from '@/shared/i18n/locale';
import { getAppUrl } from '@/shared/lib/app-url';
import { initials } from '@/shared/lib/initials';
import { legalUrl } from '@/shared/lib/landing-url';
import { MAIL_COLOR_SCHEME_META, MAIL_DARK_STYLE, markImage } from './dark-mode';

export const APP_ORIGIN = getAppUrl();

const SANS =
	"'Mona Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const INK = '#0A0A0A';
const BODY = '#404040';
const MUTED = '#737373';
const LINE = '#E5E5E5';
// The yellow head stays yellow in dark mode, so its ink is a value the dark rules never touch.
const HEAD_BG = '#FFD32B';
const HEAD_INK = '#17181A';
const OWES_COLOR = '#E7000B';
const SETTLED_COLOR = '#14874E';

type Tone = 'owes' | 'settled';

export type MailBlock =
	| { kind: 'paragraph'; text: string }
	| { kind: 'steps'; items: string[] }
	| {
			kind: 'rows';
			rows: Array<{ label: string; detail?: string; value?: string; tone?: Tone }>;
	  }
	| { kind: 'code'; label: string; value: string }
	| { kind: 'people'; names: string[]; caption: string }
	| { kind: 'amount'; label: string; value: string; tone: Tone };

export interface BrandMailSpec {
	/** Language of the shell (`lang`, footer and fallback text); the caller supplies the copy. */
	locale?: Locale;
	subject: string;
	preheader: string;
	/** Context line above the title, e.g. the WG name or "Invitation". */
	eyebrow: string;
	/** Right-aligned label in the head, e.g. a date; omitted when empty. */
	headLabel?: string;
	title: string;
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

export function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

function toneColor(tone: Tone | undefined): string {
	if (tone === 'owes') return OWES_COLOR;
	if (tone === 'settled') return SETTLED_COLOR;
	return INK;
}

function renderBlock(block: MailBlock): string {
	switch (block.kind) {
		case 'paragraph':
			return `<tr><td style="padding:0 0 18px 0;font-family:${SANS};font-size:15px;line-height:1.6;color:${BODY};">${escapeHtml(block.text)}</td></tr>`;
		case 'steps':
			return `<tr><td style="padding:0 0 24px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${block.items
				.map(
					(item, index) =>
						`<tr><td valign="top" width="36" style="padding:10px 0;border-top:1px solid ${LINE};font-family:${SANS};font-size:12px;line-height:1.6;color:${MUTED};">${index + 1}</td><td valign="top" style="padding:10px 0;border-top:1px solid ${LINE};font-family:${SANS};font-size:15px;line-height:1.6;color:${INK};">${escapeHtml(item)}</td></tr>`,
				)
				.join('')}</table></td></tr>`;
		case 'rows':
			return `<tr><td style="padding:0 0 24px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${block.rows
				.map((row) => {
					const detail = row.detail
						? `<span style="display:block;font-size:13px;line-height:1.5;color:${MUTED};">${escapeHtml(row.detail)}</span>`
						: '';
					const value =
						row.value === undefined
							? ''
							: `<td align="right" valign="top" style="padding:10px 0 10px 16px;border-top:1px solid ${LINE};font-family:${SANS};font-weight:600;font-size:15px;line-height:1.5;color:${toneColor(row.tone)};white-space:nowrap;">${escapeHtml(row.value)}</td>`;
					return `<tr><td valign="top" style="padding:10px 0;border-top:1px solid ${LINE};font-family:${SANS};font-size:15px;line-height:1.5;color:${INK};">${escapeHtml(row.label)}${detail}</td>${value}</tr>`;
				})
				.join('')}</table></td></tr>`;
		case 'code':
			return `<tr><td style="padding:0 0 24px 0;"><div style="font-family:${SANS};font-size:13px;line-height:1.4;color:${MUTED};padding-bottom:8px;">${escapeHtml(block.label)}</div><div style="font-family:${SANS};font-weight:700;font-size:32px;line-height:1.2;letter-spacing:0.08em;color:${INK};">${escapeHtml(block.value)}</div></td></tr>`;
		case 'people': {
			const circles = block.names
				.slice(0, 5)
				.map(
					(name) =>
						`<td width="36" style="padding:0 8px 0 0;"><div style="width:36px;height:36px;line-height:36px;border-radius:18px;background-color:#F5F5F5;border:1px solid ${LINE};text-align:center;font-family:${SANS};font-weight:700;font-size:14px;color:${INK};">${escapeHtml(initials(name, 1))}</div></td>`,
				)
				.join('');
			return `<tr><td style="padding:0 0 24px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${circles}</tr></table><div style="padding-top:10px;font-family:${SANS};font-size:14px;line-height:1.5;color:${BODY};">${escapeHtml(block.caption)}</div></td></tr>`;
		}
		case 'amount': {
			const color = toneColor(block.tone);
			return `<tr><td style="padding:0 0 20px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle" style="font-family:${SANS};font-weight:500;font-size:15px;line-height:1.4;color:${color};"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background-color:${color};margin-right:10px;vertical-align:middle;"></span>${escapeHtml(block.label)}</td><td align="right" valign="middle" style="font-family:${SANS};font-weight:700;font-size:22px;line-height:1.2;color:${color};white-space:nowrap;">${escapeHtml(block.value)}</td></tr></table></td></tr>`;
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

function head(label: string | undefined): string {
	const mark = markImage();
	const right = label
		? `<td align="right" valign="middle" style="font-family:${SANS};font-size:14px;line-height:1;font-weight:600;color:${HEAD_INK};white-space:nowrap;">${escapeHtml(label)}</td>`
		: '';
	return `<tr><td bgcolor="${HEAD_BG}" style="background-color:${HEAD_BG};padding:22px 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle" width="1" style="padding-right:10px;">${mark}</td><td valign="middle" style="font-family:${SANS};font-weight:700;font-size:17px;line-height:1;letter-spacing:-0.02em;color:${HEAD_INK};">ManaWG</td>${right}</tr></table></td></tr>`;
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
	const line = [escapeHtml(APP_ORIGIN.replace(/^https?:\/\//, '')), ...anchors].join(' &nbsp; ');
	return `<tr><td bgcolor="#FAFAFA" style="background-color:#FAFAFA;padding:22px 32px;"><div style="font-family:${SANS};font-size:12px;line-height:1.55;color:${MUTED};">${escapeHtml(spec.footerNote)}</div><div style="padding-top:6px;font-family:${SANS};font-size:12px;line-height:1.55;color:${MUTED};">${line}</div></td></tr>`;
}

function button(spec: BrandMailSpec, t: ShellT): string {
	if (!spec.button) return '';
	const fallback = spec.linkFallback
		? `<tr><td style="padding:14px 0 0 0;font-family:${SANS};font-size:12px;line-height:1.6;color:${MUTED};word-break:break-all;">${escapeHtml(t('shell.linkFallback', { url: spec.linkFallback }))}</td></tr>`
		: '';
	const secondary = spec.secondaryButton
		? `<tr><td style="padding:12px 0 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="border:1px solid ${LINE};border-radius:999px;"><a href="${escapeHtml(spec.secondaryButton.url)}" style="display:inline-block;padding:14px 23px;font-family:${SANS};font-size:16px;line-height:1.3;font-weight:600;color:${INK};text-decoration:none;border-radius:999px;">${escapeHtml(spec.secondaryButton.label)}</a></td></tr></table></td></tr>`
		: '';
	return `<tr><td style="padding:4px 0 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#171717" style="background-color:#171717;border-radius:999px;"><a href="${escapeHtml(spec.button.url)}" style="display:inline-block;padding:15px 24px;font-family:${SANS};font-size:16px;line-height:1.3;font-weight:600;color:#FAFAFA;text-decoration:none;border-radius:999px;">${escapeHtml(spec.button.label)}</a></td></tr></table></td></tr>${secondary}${fallback}`;
}

export function renderBrandMail(spec: BrandMailSpec): RenderedMail {
	const locale = spec.locale ?? DEFAULT_LOCALE;
	const t = serverT(locale, 'mail');
	// The head already says ManaWG.
	const eyebrow =
		spec.eyebrow === 'ManaWG'
			? ''
			: `<tr><td style="padding:0 0 14px 0;font-family:${SANS};font-size:14px;line-height:1.4;font-weight:600;color:${MUTED};">${escapeHtml(spec.eyebrow)}</td></tr>`;
	const title = `<tr><td style="padding:0 0 24px 0;font-family:${SANS};font-weight:700;font-size:30px;line-height:1.12;letter-spacing:-0.03em;color:${INK};">${escapeHtml(spec.title)}</td></tr>`;
	const html = `<!DOCTYPE html>
<html lang="${htmlLang(locale)}" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${MAIL_COLOR_SCHEME_META}
<title>${escapeHtml(spec.subject)}</title>
${MAIL_DARK_STYLE}
</head>
<body style="margin:0;padding:0;background-color:#F5F5F5;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">${escapeHtml(spec.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F5F5" style="background-color:#F5F5F5;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background-color:#FFFFFF;border-radius:24px;border-collapse:separate;overflow:hidden;">
${head(spec.headLabel)}
<tr><td style="padding:32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
${eyebrow}
${title}
${spec.blocks.map(renderBlock).join('\n')}
${button(spec, t)}
</table></td></tr>
${footer(spec, t, locale)}
</table>
</td></tr>
</table>
</body>
</html>
`;
	const text = [
		spec.eyebrow === 'ManaWG' ? 'ManaWG' : `ManaWG · ${spec.eyebrow}`,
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
