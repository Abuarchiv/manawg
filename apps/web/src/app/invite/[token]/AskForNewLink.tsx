'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { copyText } from '@/core/utils/clipboard';

const COPIED_RESET_MS = 1500;

/** A dead link ends the visit; this copies a ready-made request for a new link to send to the inviter. */
export function AskForNewLink() {
	const t = useTranslations('entry.invite');
	const [copied, setCopied] = useState(false);
	const [copyFailed, setCopyFailed] = useState(false);
	const timerRef = useRef<number | null>(null);
	useEffect(
		() => () => {
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		},
		[],
	);
	async function copy(): Promise<void> {
		if (!(await copyText(t('expiredMessage')))) return setCopyFailed(true);
		setCopyFailed(false);
		setCopied(true);
		if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		timerRef.current = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
	}
	return (
		<>
			<p className="ml-auto max-w-[88%] rounded-3xl rounded-br-md bg-brand px-4 py-3 text-body text-on-brand select-all">
				{t('expiredMessage')}
			</p>
			<div className="flex flex-col gap-2.5">
				<Button type="button" variant="plate" size="lg" onClick={() => void copy()}>
					{copied && <CheckIcon data-icon="inline-start" aria-hidden />}
					{copied ? t('messageCopied') : t('copyMessage')}
				</Button>
				{copyFailed && (
					<p role="alert" className="text-center text-meta text-destructive-text">
						{t('copyFailed')}
					</p>
				)}
			</div>
			<span aria-live="polite" className="sr-only">
				{copied ? t('messageCopied') : ''}
			</span>
		</>
	);
}
