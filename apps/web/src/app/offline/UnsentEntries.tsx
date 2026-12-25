'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ThingPhoto } from '@/components/ui/thing';
import { SectionHead } from '@/components/wg/SectionHead';
import { discardEntry, entryThing } from '@/components/wg/unsent-entry';
import { needsManualOfflineResolution } from '@/core/offline/offline-client';
import { getOfflineActionSummary, type OfflineAction } from '@/core/offline/offline-queue';
import { relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

/** What still waits on this device, newest first. One the server refused can be thrown away. */
export function UnsentEntries({
	entries,
	editHref,
	onDiscardFailed,
}: {
	entries: OfflineAction[];
	/** Where entries can be changed; pages of a flat cannot be opened offline. */
	editHref: string | null;
	onDiscardFailed: () => void;
}) {
	const t = useTranslations('entry.offline');
	const tQueue = useTranslations('offline.queue');
	const locale = useLocale() as Locale;
	const message = useMessage();
	const [discarding, setDiscarding] = useState<OfflineAction | null>(null);
	const nameOf = (entry: OfflineAction) => message(getOfflineActionSummary(entry).detail);

	async function discard(entry: OfflineAction): Promise<void> {
		if (!(await discardEntry(entry))) onDiscardFailed();
	}

	return (
		<section aria-labelledby="unsent-heading" className="flex flex-col gap-2">
			<SectionHead id="unsent-heading">{t('unsent')}</SectionHead>
			<ul aria-labelledby="unsent-heading" className="flex flex-col">
				{entries.toReversed().map((entry) => {
					const name = nameOf(entry);
					const error = entry.lastErrorMessage ? message(entry.lastErrorMessage) : entry.lastError;
					return (
						<li key={entry.id} className="@container flex items-start gap-3.5 py-2">
							<span
								aria-hidden
								className="flex size-16 shrink-0 items-center justify-center @max-[13rem]:hidden"
							>
								<ThingPhoto thing={entryThing(entry.type, name, locale)} box={70} />
							</span>
							<div className="flex min-h-16 min-w-0 flex-1 flex-col justify-center [overflow-wrap:anywhere]">
								<span className="line-clamp-2 text-body font-semibold">{name}</span>
								<span className="text-meta text-muted-foreground">
									{message(getOfflineActionSummary(entry).title)},{' '}
									{message(relativeTimeMessage(entry.createdAt, Date.now(), locale))}
								</span>
								{error && (
									<p className="pt-1 text-meta text-pretty text-destructive-text">{error}</p>
								)}
								{needsManualOfflineResolution(entry) && (
									<Button
										type="button"
										variant="secondary"
										aria-label={tQueue('discardLabel', { name })}
										onClick={() => setDiscarding(entry)}
										className="mt-2 self-start"
									>
										{tQueue('discard')}
									</Button>
								)}
							</div>
						</li>
					);
				})}
			</ul>
			{editHref && (
				<Link href={editHref} className={buttonVariants({ variant: 'ghost' })}>
					{t('edit')}
				</Link>
			)}
			<ConfirmDialog
				open={discarding !== null}
				onClose={() => setDiscarding(null)}
				onConfirm={() => discarding && void discard(discarding)}
				title={tQueue('discardTitle')}
				description={discarding ? tQueue('discardBody', { name: nameOf(discarding) }) : ''}
				confirmLabel={tQueue('discard')}
				cancelLabel={tQueue('keep')}
				variant="danger"
			/>
		</section>
	);
}
