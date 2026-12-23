'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import type { useUnsent } from '@/components/wg/use-unsent';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import {
	buildDraftKey,
	buildQueueEditDraft,
	buildQueueEditHref,
	isEmptyModuleDraft,
	readDraft,
	writeDraft,
} from '@/core/offline/drafts';
import {
	discardQueuedEntry,
	editQueuedPayload,
	needsManualOfflineResolution,
	offlineQueueReplaySupported,
	updateOfflineQueue,
} from '@/core/offline/offline-client';
import { holdsImageReview } from '@/core/offline/offline-failure-copy';
import { isPendingImageToken, removePendingImage } from '@/core/offline/offline-images';
import { getOfflineActionSummary, type OfflineAction } from '@/core/offline/offline-queue';
import { relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { choreThing, eventThing, expenseThing, groceryThing, type Thing } from '@/shared/things';

/** The photo of what an entry is about, found by the words it carries. */
function entryThing(type: OfflineAction['type'], words: string): Thing {
	if (type.startsWith('shopping.')) return groceryThing(words) ?? 'tote';
	if (type.startsWith('chore.')) return choreThing(words);
	if (type === 'absence.create') return 'suitcase';
	if (type === 'announcement.create') return eventThing(words) ?? 'mailbox';
	return expenseThing(words);
}

function entryPage(shareCode: string, type: OfflineAction['type']): string {
	const page = type.startsWith('shopping.')
		? 'shopping'
		: type === 'announcement.create'
			? 'pinboard'
			: type.startsWith('expense.') || type.startsWith('recurring.')
				? 'expenses'
				: 'chores';
	return `/wg/${encodeURIComponent(shareCode)}/${page}`;
}

/**
 * True when the server clearly turned the entry down. Any other hold means it may be stored
 * already, and changing it then would store it twice.
 */
function wasRefused(entry: OfflineAction): boolean {
	return entry.lastErrorMessage?.key === 'offline.state.serverCheck';
}

/** Entries that are only on this device, newest first, each with what can be done about it. */
export function UnsentList({
	shareCode,
	memberId,
	unsent: { entries, sending, failed, send },
	onLeave,
}: {
	shareCode: string;
	memberId: string;
	unsent: ReturnType<typeof useUnsent>;
	/** The page of an entry opens; a sheet around the list closes. */
	onLeave?: () => void;
}) {
	const t = useTranslations('offline.queue');
	const locale = useLocale() as Locale;
	const message = useMessage();
	const online = useOnlineStatus();
	const [discarding, setDiscarding] = useState<OfflineAction | null>(null);
	const [note, setNote] = useState<{ id: string; text: Message } | null>(null);
	const nameOf = (entry: OfflineAction) => message(getOfflineActionSummary(entry).detail);
	const waiting = entries.some((entry) => !needsManualOfflineResolution(entry));

	function dropPhoto(imageUrl: unknown): void {
		if (typeof imageUrl === 'string' && isPendingImageToken(imageUrl)) {
			void removePendingImage(imageUrl, memberId).catch(() => undefined);
		}
	}

	async function discard(entry: OfflineAction): Promise<void> {
		if ((await discardQueuedEntry(shareCode, entry.id)) === 'storage_blocked') {
			setNote({ id: entry.id, text: { key: 'offline.queue.storageBlocked' } });
			return;
		}
		dropPhoto(entry.payload.imageUrl);
	}

	async function sendWithoutPhoto(entry: OfflineAction): Promise<void> {
		const saved = await updateOfflineQueue((actions) =>
			actions.map((action) =>
				action.id === entry.id ? editQueuedPayload(action, { imageUrl: null }) : action,
			),
		);
		if (!saved) {
			setNote({ id: entry.id, text: { key: 'offline.queue.storageBlocked' } });
			return;
		}
		dropPhoto(entry.payload.imageUrl);
		if (online) void send();
	}

	function edit(entry: OfflineAction): void {
		const draft = buildQueueEditDraft(entry, locale);
		if (!draft) return;
		const key = buildDraftKey(shareCode, memberId, draft.module);
		// Something unfinished in that form must not be lost to this entry.
		const existing = readDraft<Record<string, unknown>>(key);
		if (
			existing &&
			!isEmptyModuleDraft(draft.module, existing, memberId) &&
			JSON.stringify(existing) !== JSON.stringify(draft.draft)
		) {
			setNote({ id: entry.id, text: { key: 'offline.queue.draftExists' } });
			return;
		}
		if (!writeDraft(key, draft.draft)) {
			setNote({ id: entry.id, text: { key: 'offline.queue.storageBlocked' } });
			return;
		}
		// A full load: the forms read their draft once, when they mount.
		window.location.assign(
			buildQueueEditHref(shareCode, draft.module, {
				openAbsencesPanel: entry.type === 'absence.create',
			}),
		);
	}

	/** The way forward besides throwing it away; pages of the flat do not open offline. */
	function remedy(entry: OfflineAction, name: string) {
		if (holdsImageReview(entry)) {
			return (
				<Button
					type="button"
					variant="secondary"
					disabled={sending}
					aria-label={t('withoutPhotoLabel', { name })}
					onClick={() => void sendWithoutPhoto(entry)}
				>
					{t('withoutPhoto')}
				</Button>
			);
		}
		if (!online) return null;
		const held = needsManualOfflineResolution(entry);
		if ((!held || wasRefused(entry)) && buildQueueEditDraft(entry, locale)) {
			return (
				<Button
					type="button"
					variant="secondary"
					disabled={sending}
					aria-label={t('editLabel', { name })}
					onClick={() => edit(entry)}
				>
					{t('edit')}
				</Button>
			);
		}
		if (!held) return null;
		return (
			<Link
				href={entryPage(shareCode, entry.type)}
				onClick={() => onLeave?.()}
				aria-label={t('lookLabel', { name })}
				className={buttonVariants({ variant: 'secondary' })}
			>
				{t('look')}
			</Link>
		);
	}

	return (
		<div className="flex min-w-0 flex-col gap-3">
			{waiting && !online && (
				<p className="text-meta text-pretty text-muted-foreground">{t('waiting')}</p>
			)}
			<ul aria-label={t('title')} className="flex flex-col gap-5">
				{entries.toReversed().map((entry) => {
					const name = nameOf(entry);
					const reason =
						note?.id === entry.id
							? note.text
							: needsManualOfflineResolution(entry)
								? (entry.lastErrorMessage ?? { key: 'offline.failure.rejected.detail' as const })
								: null;
					return (
						<li key={entry.id} className="@container flex flex-col gap-2.5">
							<div className="flex min-w-0 items-center gap-3.5">
								<span
									aria-hidden
									// Without a connection a photo may be missing; a plain tile then keeps its place.
									className="flex size-16 shrink-0 items-center justify-center rounded-2xl has-[img[style*=hidden]]:bg-secondary @max-[13rem]:hidden"
								>
									<ThingPhoto thing={entryThing(entry.type, name)} box={70} />
								</span>
								<div className="flex min-w-0 flex-1 flex-col gap-0.5 [overflow-wrap:anywhere]">
									<span className="line-clamp-2 text-body font-semibold">{name}</span>
									<span className="text-meta text-muted-foreground">
										{t('meta', {
											place: message(getOfflineActionSummary(entry).title),
											time: message(relativeTimeMessage(entry.createdAt, Date.now(), locale)),
										})}
									</span>
									{/* Stays mounted, so a note that appears after a tap is announced. */}
									<span role="status" className="text-meta text-pretty text-destructive-text">
										{reason && message(reason)}
									</span>
								</div>
							</div>
							<div className="grid auto-cols-fr grid-flow-col gap-2 @max-[15rem]:grid-flow-row">
								{remedy(entry, name)}
								<Button
									type="button"
									variant="secondary"
									disabled={sending}
									aria-label={t('discardLabel', { name })}
									onClick={() => setDiscarding(entry)}
								>
									{t('discard')}
								</Button>
							</div>
						</li>
					);
				})}
			</ul>
			{waiting && online && offlineQueueReplaySupported() && (
				<div className="flex flex-col gap-2 pt-2">
					<p role="status" className="text-center text-meta text-destructive-text empty:hidden">
						{failed && message({ key: 'offline.copy.syncNotStarted' })}
					</p>
					<Button type="button" size="lg" disabled={sending} onClick={() => void send()}>
						{sending && <Spinner aria-hidden />}
						{t('send')}
					</Button>
				</div>
			)}
			<ConfirmDialog
				open={discarding !== null}
				onClose={() => setDiscarding(null)}
				onConfirm={() => discarding && void discard(discarding)}
				title={t('discardTitle')}
				description={discarding ? t('discardBody', { name: nameOf(discarding) }) : ''}
				confirmLabel={t('discard')}
				cancelLabel={t('keep')}
				variant="danger"
			/>
		</div>
	);
}
