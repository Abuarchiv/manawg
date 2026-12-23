'use client';

import { useRef, useState } from 'react';
import { type CreatedInvite, createInvite } from '@/components/wg/invite-share';
import { refreshCachedFetch } from '@/core/hooks/use-cached-fetch';
import { apiFetch } from '@/core/infra/api-client';
import type { Message } from '@/shared/i18n/message';

export interface InviteListItem {
	id: string;
	createdAt: string;
	expiresAt: string;
	maxUses: number;
	useCount: number;
	createdByName: string | null;
}

export interface InviteList {
	invites: InviteListItem[];
	mailConfigured: boolean;
}

export const inviteListUrl = (shareCode: string) =>
	`/api/wg/${encodeURIComponent(shareCode)}/invites`;

/** The link of the last visit; the server never lists it again. Signing out clears `manawg:`. */
function readKept(storageKey: string): CreatedInvite | null {
	try {
		const kept = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as CreatedInvite | null;
		return kept?.id && kept.url && Date.parse(kept.expiresAt) > Date.now() ? kept : null;
	} catch {
		return null;
	}
}

function writeKept(storageKey: string, invite: CreatedInvite | null): void {
	try {
		if (invite) localStorage.setItem(storageKey, JSON.stringify(invite));
		else localStorage.removeItem(storageKey);
	} catch {
		// With blocked storage the link lasts for this visit.
	}
}

/**
 * Your invitation to this flat. Opening the sheet shows the link you made before for as long as it
 * works, because a flat can only hold a limited number of active invitations; a new one is made
 * when there is none or when you ask for it.
 */
export function useInviteLink(shareCode: string, memberId: string) {
	const [open, setOpen] = useState(false);
	const [invite, setInvite] = useState<CreatedInvite | null>(null);
	const [error, setError] = useState<Message | null>(null);
	const busyRef = useRef(false);
	const storageKey = `manawg:invite-link:${shareCode}:${memberId}`;
	const refreshList = () => refreshCachedFetch(inviteListUrl(shareCode), { memberId });

	/** The kept link, unless someone revoked it or it is used up. */
	async function stillWorking(): Promise<CreatedInvite | null> {
		const kept = readKept(storageKey);
		if (!kept) return null;
		const list = await apiFetch<InviteList>(inviteListUrl(shareCode), { memberId });
		// Without an answer nothing speaks against the link, and a new one could not be made either.
		if (!list.ok) return kept;
		const listed = list.data.invites.find(({ id }) => id === kept.id);
		return listed && listed.useCount < listed.maxUses ? kept : null;
	}

	/** Whether a new link was made. */
	async function load({ fresh }: { fresh: boolean }): Promise<boolean> {
		if (busyRef.current) return false;
		busyRef.current = true;
		setError(null);
		try {
			if (!fresh) {
				const kept = await stillWorking();
				setInvite(kept);
				if (kept) return false;
			}
			const result = await createInvite(shareCode, memberId);
			if (!result.ok) {
				setError(result.message);
				return false;
			}
			writeKept(storageKey, result.invite);
			setInvite(result.invite);
			void refreshList();
			return true;
		} finally {
			busyRef.current = false;
		}
	}

	return {
		open,
		setOpen,
		invite,
		error,
		create: () => load({ fresh: true }),
		refreshList,
		start: () => {
			setOpen(true);
			void load({ fresh: false });
		},
		/** A revoked link must not be offered again. */
		forget: (id: string) => {
			if (readKept(storageKey)?.id === id) writeKept(storageKey, null);
			setInvite((current) => (current?.id === id ? null : current));
		},
	};
}

export type InviteLink = ReturnType<typeof useInviteLink>;
