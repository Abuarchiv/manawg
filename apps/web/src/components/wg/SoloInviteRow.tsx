'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CloseIcon, ShareIcon } from '@/components/ui/icons';
import { useCurrentInviteShare } from '@/components/wg/use-current-invite-share';
import { useWg } from '@/components/wg/WgContextProvider';
import { cn } from '@/shared/lib/cn';

/**
 * One quiet line with the invite action while nobody else lives in the WG; gone once someone joins.
 * Left-aligned above a list by default, centered inside an empty state.
 * With `dismissKey` it gets a close button and stays hidden for this WG and member once closed;
 * `onDismiss` runs right before it disappears, so the caller can move focus.
 */
export function SoloInviteRow({
	centered = false,
	text,
	dismissKey,
	onDismiss,
}: {
	centered?: boolean;
	text?: string;
	dismissKey?: string;
	onDismiss?: () => void;
}) {
	const { wg, identity, members } = useWg();
	const storageKey =
		dismissKey && `manawg:solo-invite-dismissed:${dismissKey}:${wg.id}:${identity.memberId}`;
	// Unknown until localStorage was read, so a dismissed row does not flash on load.
	const [dismissed, setDismissed] = useState<boolean | null>(storageKey ? null : false);
	useEffect(() => {
		if (!storageKey) return;
		try {
			setDismissed(localStorage.getItem(storageKey) !== null);
		} catch {
			setDismissed(false);
		}
	}, [storageKey]);
	if (dismissed !== false || members.filter((member) => member.active).length >= 2) return null;
	const dismiss = storageKey
		? () => {
				onDismiss?.();
				setDismissed(true);
				try {
					localStorage.setItem(storageKey, '1');
				} catch {
					// With blocked storage, dismissal still lasts for this mounted view.
				}
			}
		: undefined;
	return <SoloInviteContent centered={centered} text={text} onDismiss={dismiss} />;
}

function SoloInviteContent({
	centered,
	text,
	onDismiss,
}: {
	centered: boolean;
	text: string | undefined;
	onDismiss: (() => void) | undefined;
}) {
	const t = useTranslations('home.soloInvite');
	const invite = useTranslations('home.invite');
	const notice = useTranslations('home.inviteCard');
	const { state, shared, sharing, share, retry } = useCurrentInviteShare('row');
	return (
		<div
			className={cn(
				'flex flex-col text-meta text-muted-foreground',
				centered ? 'items-center text-center' : 'items-start',
			)}
		>
			<div className="flex items-start gap-1">
				<p>{text ?? t('text')}</p>
				{onDismiss && (
					<Button
						type="button"
						variant="ghost"
						size="icon-sm"
						className="-mt-1 shrink-0"
						aria-label={t('dismiss')}
						onClick={onDismiss}
					>
						<CloseIcon aria-hidden />
					</Button>
				)}
			</div>
			<Button
				type="button"
				variant="ghost"
				className={cn('h-auto whitespace-normal text-foreground', !centered && '-ml-3 px-3')}
				disabled={sharing || state.status === 'loading'}
				onClick={state.status === 'failed' ? retry : () => void share()}
			>
				<ShareIcon data-icon="inline-start" aria-hidden />
				{state.status === 'failed' ? notice('retry') : invite('invite')}
			</Button>
			{shared && <output aria-live="polite">{notice(shared)}</output>}
		</div>
	);
}
