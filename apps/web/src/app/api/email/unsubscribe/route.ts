import { type NextRequest, NextResponse } from 'next/server';
import { rateLimitResponse } from '@/core/http/api-errors';
import { requestLocale } from '@/core/i18n/request-locale';
import { serverT } from '@/core/i18n/server-t';
import { GREEN, INK, MUTED, monaSansFaces, plateBackground, SHEET } from '@/core/mail/dark-mode';
import { disableMailKind, memberLocale, verifyUnsubscribeToken } from '@/core/mail/unsubscribe';
import { checkRateLimit, clientIpKey, unsubscribeLimiter } from '@/core/rate-limit';
import { htmlLang, type Locale } from '@/shared/i18n/locale';

const PAGE_HEADERS = {
	'Content-Type': 'text/html; charset=utf-8',
	'Cache-Control': 'private, no-store',
	'Referrer-Policy': 'no-referrer',
	'X-Robots-Tag': 'noindex',
};

// Fonts and pictures come from this origin; the route sends no Content-Security-Policy of its own.
const STYLE = `${monaSansFaces('')}
@font-face{font-family:Newsreader;font-weight:400;src:url(/email/newsreader-latin.woff2) format('woff2')}
:root{color-scheme:light dark;--sheet:light-dark(${SHEET},#0f0f10);--ink:light-dark(${INK},#f6f5f2);--muted:light-dark(${MUTED},#a4a5a8);--plate:${plateBackground(SHEET)}}
@media(prefers-color-scheme:dark){:root{--plate:${plateBackground('#0F0F10')}}}
html{background:light-dark(#ebeae6,#050505)}
body{margin:0;font:420 15px/20px 'Mona Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;letter-spacing:-.005em;-webkit-font-smoothing:antialiased}
main{box-sizing:border-box;overflow-x:clip;display:flex;flex-direction:column;min-height:100svh;max-width:25.125rem;margin:0 auto;background:${GREEN};color:#fff}
.stage{display:flex;flex-direction:column;padding:0 20px 3.25rem}
.brand{display:flex;align-items:center;min-height:60px}
.brand img{display:block;height:24px}
h1{margin:12px 0 0;font:400 var(--head) Newsreader,Georgia,'Times New Roman',serif;letter-spacing:0;text-wrap:balance;overflow-wrap:anywhere;hyphens:auto}
.art{position:relative;height:15rem}
.art div{position:absolute;inset:0;container-type:size}
.art img{position:absolute;left:50%;top:max(0px,calc(100cqh + 1.75rem - 74.667cqw));width:112cqw;max-width:none;transform:translateX(-50%)}
.sheet{position:relative;display:flex;flex:1;flex-direction:column;gap:24px;margin-top:-2rem;padding:1.25rem 20px calc(1.25rem + env(safe-area-inset-bottom,0px));border-radius:2rem 2rem 0 0;background:var(--sheet);color:var(--ink)}
p{margin:0;font-size:16px;line-height:21px;letter-spacing:-.014em;text-wrap:pretty}
form{margin:0}
button{display:block;width:100%;min-height:52px;border:0;border-radius:0;background:var(--plate);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer}
button:focus-visible{outline:2px solid var(--ink);outline-offset:4px}
small{display:block;font-size:14px;line-height:18px;color:var(--muted)}`;

/** Size of the headline as on the entry pages: the longest word decides, so it stays in one piece. */
function headlineSize(heading: string): string {
	const longest = Math.max(...heading.split(/\s+/).map((word) => word.length));
	if (longest <= 9) return 'min(3.25rem,13.4vw)/1.02';
	if (longest <= 14) return 'min(2.625rem,10.8vw)/1.04';
	return 'min(2.75rem,11.4vw)/1';
}

/** An answer in the look of the entry pages: green head with the engraving, white sheet with the text. */
function page(
	locale: Locale,
	title: string,
	heading: string,
	body: string,
	status = 200,
): NextResponse {
	const html = `<!DOCTYPE html>
<html lang="${htmlLang(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="${GREEN}"><title>${title} — ManaWG</title>
<style>${STYLE}</style></head>
<body><main style="--head:${headlineSize(heading)}"><div class="stage"><div class="brand"><img src="/email/manawg-lockup.png" alt="ManaWG"></div><h1>${heading}</h1><div class="art"><div><img src="/entry/messenger.avif" alt=""></div></div></div><div class="sheet">${body}</div></main></body></html>`;
	return new NextResponse(html, { status, headers: PAGE_HEADERS });
}

function invalid(req: NextRequest): NextResponse {
	const locale = requestLocale(req);
	const t = serverT(locale, 'server-pages');
	const title = t('unsubscribe.invalidTitle');
	return page(locale, title, title, `<p>${t('unsubscribe.invalidBody')}</p>`, 400);
}

function limited(req: NextRequest): Promise<NextResponse | null> {
	return checkRateLimit(unsubscribeLimiter, `mail-unsubscribe:${clientIpKey(req)}`).then((result) =>
		rateLimitResponse(result, 'rate_limited'),
	);
}

/** Confirm page: opening the link alone never changes anything (mail scanners prefetch links). */
export async function GET(req: NextRequest): Promise<NextResponse> {
	const throttled = await limited(req);
	if (throttled) return throttled;
	const token = req.nextUrl.searchParams.get('t') ?? '';
	const parsed = verifyUnsubscribeToken(token);
	if (!parsed) return invalid(req);
	const locale = (await memberLocale(parsed.memberId)) ?? requestLocale(req);
	const t = serverT(locale, 'server-pages');
	// Setup tips have no switch in the settings, so their page does not point there.
	const hint = parsed.kind === 'onboarding' ? '' : `<small>${t('unsubscribe.hint')}</small>`;
	return page(
		locale,
		t(`unsubscribe.${parsed.kind}.title`),
		t(`unsubscribe.${parsed.kind}.question`),
		`<p>${t(`unsubscribe.${parsed.kind}.explain`)}</p><form method="post" action="/api/email/unsubscribe?t=${encodeURIComponent(token)}"><input type="hidden" name="List-Unsubscribe" value="One-Click"><button type="submit">${t('unsubscribe.submit')}</button></form>${hint}`,
	);
}

/**
 * RFC 8058 one-click target and the confirm form's submit. Deliberately not blocked by
 * MIGRATION_READ_ONLY: mail clients do not retry a one-click post.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
	const throttled = await limited(req);
	if (throttled) return throttled;
	const parsed = verifyUnsubscribeToken(req.nextUrl.searchParams.get('t') ?? '');
	if (!parsed) return invalid(req);
	await disableMailKind(parsed.memberId, parsed.kind);
	const locale = (await memberLocale(parsed.memberId)) ?? requestLocale(req);
	const t = serverT(locale, 'server-pages');
	return page(
		locale,
		t('unsubscribe.doneTitle'),
		t('unsubscribe.doneHeading'),
		`<p>${t(`unsubscribe.${parsed.kind}.done`)}</p>`,
	);
}
