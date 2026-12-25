'use client';

import { useRouter } from 'next/navigation';
import { subjectError } from '@/components/wg/settings/settings-errors';
import { useWg } from '@/components/wg/WgContextProvider';
import { mutationError, NETWORK_ERROR_CODE } from '@/core/http/error-codes';
import { apiFetch } from '@/core/infra/api-client';
import type { Message } from '@/shared/i18n/message';

function memberError(status: number, error: string): Message {
	if (status === 409 && error === 'name_taken') return { key: 'settings.memberName.errors.taken' };
	if (error === 'name_changed') return { key: 'settings.memberName.errors.changed' };
	const subject: Message = { key: 'settings.memberName.errors.subject' };
	return mutationError(
		subject,
		status === 0 ? NETWORK_ERROR_CODE : error,
		{},
		{
			key: 'common.errors.withSubject',
			values: { subject, detail: { key: 'common.errors.retry' } },
		},
	);
}

/** Saves a new name for the member or, as an admin, for the flat. Resolves to the problem, or null once saved. */
export function useRename() {
	const router = useRouter();
	const { wg, identity, refreshMembers } = useWg();
	const wgUrl = `/api/wg/${encodeURIComponent(wg.shareCode)}`;
	const patch = (url: string, body: Record<string, string>) =>
		apiFetch<unknown>(url, {
			method: 'PATCH',
			memberId: identity.memberId,
			body: JSON.stringify(body),
		});

	async function renameMember(name: string): Promise<Message | null> {
		const res = await patch(`${wgUrl}/members/${encodeURIComponent(identity.memberId)}`, {
			name,
			expectedName: identity.name,
		});
		if (!res.ok) return memberError(res.status, res.error);
		await refreshMembers();
		return null;
	}

	async function renameWg(name: string): Promise<Message | null> {
		const res = await patch(wgUrl, { name });
		if (!res.ok) {
			if (res.status === 403) return { key: 'settings.wgName.errors.adminOnly' };
			return subjectError(
				'settings.wgName.errors.subject',
				res.status === 0 ? 'common.errors.network' : 'common.errors.retry',
			);
		}
		router.refresh();
		return null;
	}

	return { renameMember, renameWg };
}
