import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { apiFetch } from '@/core/infra/api-client';
import { leaveLineForChat } from '@/core/offline/chat-handoff';

/** As long as the server does not send a second push from the same member. */
const TOLD_MS = 2 * 60 * 60 * 1000;

type Hint = 'nobody' | 'unsure';
type Failure = 'offline' | 'failed';

/** Tells the flatmates that this member is about to go shopping, so they can add what is missing. */
export function GoingShopping({
	shareCode,
	memberId,
	onListChanged,
}: {
	shareCode: string;
	memberId: string;
	/** The server saw an empty list: this device is behind. */
	onListChanged: () => void;
}) {
	const t = useTranslations('shopping.trip');
	const storageKey = `manawg:shopping-trip:${shareCode}:${memberId}`;
	const [told, setTold] = useState(false);
	const [sending, setSending] = useState(false);
	const [hint, setHint] = useState<Hint | null>(null);
	const [failure, setFailure] = useState<Failure | null>(null);

	useEffect(() => {
		try {
			setTold(Date.now() - Number(localStorage.getItem(storageKey)) < TOLD_MS);
		} catch {
			// Blocked storage: the server still answers a second tap with the cooldown.
		}
	}, [storageKey]);

	function markTold(): void {
		setTold(true);
		try {
			localStorage.setItem(storageKey, String(Date.now()));
		} catch {
			// The state lasts for this view.
		}
	}

	async function announce(): Promise<void> {
		if (told || sending) return;
		setSending(true);
		setHint(null);
		setFailure(null);
		const res = await apiFetch<{ sent: number; warning: string | null }>(
			`/api/wg/${encodeURIComponent(shareCode)}/shopping/trip`,
			{ method: 'POST', memberId },
		);
		setSending(false);
		if (res.ok) {
			if (res.data.sent > 0) markTold();
			else setHint(res.data.warning === 'notification_delivery_unknown' ? 'unsure' : 'nobody');
			return;
		}
		if (res.error === 'shopping_trip_cooldown') markTold();
		else if (res.error === 'nothing_open' || res.error === 'alone_in_flat') onListChanged();
		else setFailure(res.status === 0 ? 'offline' : 'failed');
	}

	return (
		<div className="flex flex-col gap-2">
			<Button
				type="button"
				variant="secondary"
				className="w-full"
				// aria-disabled instead of disabled: the button keeps the focus through the tap.
				aria-disabled={told || sending}
				onClick={() => void announce()}
			>
				{sending && <Spinner aria-hidden />}
				{told && <CheckIcon aria-hidden data-icon="inline-start" />}
				{t(told ? 'told' : 'action')}
			</Button>
			{failure && (
				<Alert variant="destructive">
					<AlertDescription>{t(failure)}</AlertDescription>
				</Alert>
			)}
			<output
				aria-live="polite"
				className="text-center text-meta text-muted-foreground empty:hidden"
			>
				{hint && t(hint)}
			</output>
			{hint === 'nobody' && (
				<Button
					variant="ghost"
					nativeButton={false}
					render={<Link href={`/wg/${encodeURIComponent(shareCode)}/chat`} />}
					onClick={() => leaveLineForChat(shareCode, memberId, t('askDraft'))}
				>
					{t('ask')}
				</Button>
			)}
		</div>
	);
}
