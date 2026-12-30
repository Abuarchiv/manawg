import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { type NextRequest, NextResponse } from 'next/server';
import { unwrapSignInNext } from '@/core/auth/auth-intent';
import { SESSION_HINT_COOKIE } from '@/core/auth/cookie-options';
import { funnelMarkerCookie, funnelMarkerForSession } from '@/core/auth/funnel-marker';
import { safeNextPath } from '@/core/auth/next-path';
import {
	choosePasswordHref,
	passwordPending,
	passwordRecoveryCookie,
} from '@/core/auth/password-pending';
import { createSupabaseServerClient } from '@/core/auth/server';
import { queueWelcomeMail } from '@/core/auth/welcome-mail';
import { requestOrigin } from '@/core/http/request-origin';
import { requestLocale } from '@/core/i18n/request-locale';
import { logApiError } from '@/core/infra/observability';
import { extractInviteToken } from '@/core/utils/invite-token';

function callbackError(request: NextRequest, response?: NextResponse): NextResponse {
	const url = new URL('/login', requestOrigin(request));
	url.searchParams.set('error', 'auth_callback');
	// A sign-in page as target would hide the invitation behind it; the start flow reads it
	// from `next` once the visitor has signed in on this page.
	url.searchParams.set(
		'next',
		unwrapSignInNext(safeNextPath(request.nextUrl.searchParams.get('next'))),
	);
	const redirect = response ?? NextResponse.redirect(url);
	redirect.headers.set('Location', url.toString());
	redirect.headers.set('Cache-Control', 'private, no-store');
	return redirect;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
	const code = request.nextUrl.searchParams.get('code');
	const flowId = request.nextUrl.searchParams.get('sb_flow_id');
	const next = safeNextPath(request.nextUrl.searchParams.get('next'));
	if (!code) {
		// An e-mail change confirms two links; the first one returns only a `message` and no code.
		// It worked, so go back to where the change was started instead of the error page.
		const params = request.nextUrl.searchParams;
		const partialConfirmation =
			params.has('message') && !params.has('error') && !params.has('error_description');
		const target = new URL(next, requestOrigin(request));
		// Linking a Google account starts in the settings of a flat and ends there, whatever Google
		// said. An expired mail link comes back to the same page and keeps its own message.
		const errorCode = params.get('error_code');
		const taken = errorCode === 'identity_already_exists';
		const linking =
			/^\/wg\/[^/]+\/settings$/.test(target.pathname) &&
			(taken || (params.get('error') === 'access_denied' && !errorCode));
		if ((!partialConfirmation && !linking) || !next.startsWith('/') || next.startsWith('//')) {
			return callbackError(request);
		}
		if (taken) target.searchParams.set('error', 'link_taken');
		const redirect = NextResponse.redirect(target);
		redirect.headers.set('Cache-Control', 'private, no-store');
		return redirect;
	}

	// Defense in depth: safeNextPath should already reject absolute URLs,
	// but verify at the redirect boundary so a future regression cannot
	// produce an open redirect.
	if (!next.startsWith('/') || next.startsWith('//')) {
		return callbackError(request);
	}

	const response = NextResponse.redirect(new URL(next, requestOrigin(request)));
	try {
		const supabase = createSupabaseServerClient(request, response);
		const { data, error } = await supabase.auth.exchangeCodeForSession(
			code,
			flowId !== null ? { flowId } : undefined,
		);
		if (error || !data.session) {
			// Expired or used links are 4xx outcomes and stay silent; only a failing GoTrue is logged.
			if (error && (isAuthRetryableFetchError(error) || (error.status ?? 500) >= 500)) {
				logApiError('[auth/callback] exchange failed', error);
			}
			return callbackError(request, response);
		}
		queueWelcomeMail(
			data.session.user,
			requestLocale(request),
			extractInviteToken(unwrapSignInNext(next)) !== '',
		);
		const funnelMarker = funnelMarkerForSession({
			user: data.session.user,
			next,
			hadSession: request.cookies.get(SESSION_HINT_COOKIE)?.value === '1',
		});
		if (funnelMarker) {
			response.cookies.set(funnelMarkerCookie(funnelMarker, request.nextUrl.protocol === 'https:'));
		}
		const choosePassword = await passwordPending(supabase.auth);
		if (choosePassword) {
			response.headers.set(
				'Location',
				new URL(choosePasswordHref(next), requestOrigin(request)).toString(),
			);
		}
		if (choosePassword || next === '/auth/reset') {
			response.cookies.set(
				passwordRecoveryCookie(data.session.user.id, request.nextUrl.protocol === 'https:'),
			);
		}
		return response;
	} catch (error) {
		logApiError('[auth/callback] exchange threw', error);
		return callbackError(request, response);
	}
}
