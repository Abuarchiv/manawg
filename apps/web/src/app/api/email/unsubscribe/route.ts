import { type NextRequest, NextResponse } from 'next/server';
import { rateLimitResponse } from '@/core/http/api-errors';
import { requestLocale } from '@/core/i18n/request-locale';
import { serverT } from '@/core/i18n/server-t';
import { disableMailKind, memberLocale, verifyUnsubscribeToken } from '@/core/mail/unsubscribe';
import { checkRateLimit, clientIpKey, unsubscribeLimiter } from '@/core/rate-limit';
import { htmlLang, type Locale } from '@/shared/i18n/locale';

const PAGE_HEADERS = {
	'Content-Type': 'text/html; charset=utf-8',
	'Cache-Control': 'private, no-store',
	'Referrer-Policy': 'no-referrer',
	'X-Robots-Tag': 'noindex',
};

function page(locale: Locale, title: string, body: string, status = 200): NextResponse {
	const html = `<!DOCTYPE html>
<html lang="${htmlLang(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>:root{color-scheme:light dark}body{margin:0;background:light-dark(#f4f4f1,#0f0f10);font-family:'Mona Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:light-dark(#17181a,#f6f6f4)}main{box-sizing:border-box;max-width:402px;margin:24px auto;padding:32px;background:light-dark(#fff,#1b1b1d);border-radius:30px}h1{margin:0 0 12px;font-size:28px;line-height:1.12;letter-spacing:-0.03em}p{margin:0 0 24px;font-size:16px;line-height:1.5}button{width:100%;min-height:52px;border:0;border-radius:999px;background:light-dark(#17181a,#ffd32b);color:light-dark(#fff,#17181a);font:inherit;font-weight:600;cursor:pointer}small{display:block;margin-top:24px;font-size:13px;line-height:1.4;color:light-dark(#66676b,#a5a5a8)}</style></head>
<body><main><div style="font-weight:700;margin-bottom:24px">ManaWG</div>${body}</main></body></html>`;
	return new NextResponse(html, { status, headers: PAGE_HEADERS });
}

function invalid(req: NextRequest): NextResponse {
	const locale = requestLocale(req);
	const t = serverT(locale, 'server-pages');
	const title = t('unsubscribe.invalidTitle');
	return page(locale, title, `<h1>${title}</h1><p>${t('unsubscribe.invalidBody')}</p>`, 400);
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
		`<h1>${t(`unsubscribe.${parsed.kind}.question`)}</h1><p>${t(`unsubscribe.${parsed.kind}.explain`)}</p><form method="post" action="/api/email/unsubscribe?t=${encodeURIComponent(token)}"><input type="hidden" name="List-Unsubscribe" value="One-Click"><button type="submit">${t('unsubscribe.submit')}</button></form>${hint}`,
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
		`<h1>${t('unsubscribe.doneHeading')}</h1><p>${t(`unsubscribe.${parsed.kind}.done`)}</p>`,
	);
}
