import { useEffect, useRef, useState } from 'react';
import { anySignal, REQUEST_TIMEOUT_MS } from '@/core/infra/api-client';
import type { InvitePreview } from '@/core/utils/invite-token';

function parsePreview(body: unknown): InvitePreview | null {
	if (typeof body !== 'object' || body === null) return null;
	const { wgName, inviterName, memberCount } = body as {
		wgName?: unknown;
		inviterName?: unknown;
		memberCount?: unknown;
	};
	if (typeof wgName !== 'string' || wgName === '') return null;
	return {
		wgName,
		inviterName: typeof inviterName === 'string' && inviterName ? inviterName : null,
		memberCount: typeof memberCount === 'number' && Number.isInteger(memberCount) ? memberCount : 0,
	};
}

/**
 * Who invites into which flat, for everyone who holds the link. Without a token nothing is asked;
 * a link that cannot be used calls `onDead`, any other failure just leaves the picture out.
 * With `initial`, read by the server for this page view, nothing is asked either.
 */
export function useInvitePreview(
	token: string | null,
	onDead?: () => void,
	initial: InvitePreview | null = null,
): InvitePreview | null {
	const [preview, setPreview] = useState<InvitePreview | null>(initial);
	const onDeadRef = useRef(onDead);
	onDeadRef.current = onDead;
	useEffect(() => {
		if (!token || initial) return;
		const controller = new AbortController();
		fetch(`/api/wg/invites/${encodeURIComponent(token)}/preview`, {
			cache: 'no-store',
			signal: anySignal([controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
		})
			.then(async (res) => {
				if (res.status === 404) return onDeadRef.current?.();
				if (res.ok) setPreview(parsePreview(await res.json()));
			})
			.catch(() => undefined);
		return () => controller.abort();
	}, [token, initial]);
	return preview;
}
