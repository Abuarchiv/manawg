import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { buildDraftKey, readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import {
	enqueueOfflineAction,
	queueEditBlock,
	removeQueuedAction,
} from '@/core/offline/offline-client';
import { createQueuedAnnouncement } from '@/core/offline/offline-queue';
import { resolveSubmitImage } from '@/core/offline/resolve-submit-image';
import { announcementCreateError } from '@/features/announcements/announcement-errors';
import { deliveryWarning } from '@/features/announcements/announcement-warning';
import { ANNOUNCEMENT_KINDS } from '@/features/announcements/announcement-workflow';
import { type Appointment, withAppointment } from '@/features/announcements/appointment';
import type { AnnouncementKind } from '@/features/announcements/components/announcement-types';
import { CONTENT_MAX } from '@/features/announcements/constants';
import { FLAT_INFO, withoutEmptyFields } from '@/features/announcements/flat-info';
import { type Message, useMessage } from '@/shared/i18n/message';
import type {
	AnnouncementPageContext,
	AnnouncementWriteResponse,
} from './announcement-page-context';
import { useCalendarEntry } from './use-calendar-entry';

function kindFromParam(value: string | null): AnnouncementKind | null {
	return ANNOUNCEMENT_KINDS.find((kind) => kind === value) ?? null;
}

/** Compose a post: composer state, localStorage draft, prefill from the URL and creation (online/offline). */
export function useAnnouncementComposer(
	ctx: AnnouncementPageContext,
	scrollToAnnouncement: (id: string, behavior?: ScrollBehavior) => void,
) {
	const { wg, identity, encodedShareCode, setNotice, load, refreshCount, itemsRef, commitItems } =
		ctx;
	const toast = useToast();
	const render = useMessage();
	const searchParams = useSearchParams();
	const prefillContent = searchParams.get('content');
	const prefillKind = kindFromParam(searchParams.get('kind'));
	const prefillImageUrl = searchParams.get('imageUrl');
	const prefillInfo = FLAT_INFO.find(({ id }) => id === searchParams.get('info'))?.id;
	const tInfo = useTranslations('pinboard.info');
	const addToCalendar = useCalendarEntry(wg.shareCode, identity.memberId);
	const [content, setContent] = useState('');
	const [chosenKind, setChosenKind] = useState<AnnouncementKind | null>(null);
	// Until a kind is picked by hand, a question mark at the end makes it a question.
	const kind = chosenKind ?? (content.trimEnd().endsWith('?') ? 'question' : 'info');
	const [imageUrl, setImageUrl] = useState<string | null>(null);
	const [appointment, setAppointment] = useState<Appointment | null>(null);
	const [pinned, setPinned] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const submittingRef = useRef(false);
	const announcementIdempotencyKeyRef = useRef<PendingIdempotentRequest | null>(null);
	const [error, setError] = useState<Message | null>(null);
	const [composerOpen, setComposerOpen] = useState(false);
	const [queueEditId, setQueueEditId] = useState<string | null>(null);
	const [draftHydrated, setDraftHydrated] = useState(false);
	const textareaRef = useRef<HTMLTextAreaElement | null>(null);
	const appliedPrefillRef = useRef<string | null>(null);
	const appliedInfoRef = useRef(false);
	const draftKey = buildDraftKey(wg.shareCode, identity.memberId, 'announcement');
	const prefillKey = `${prefillContent ?? ''}|${prefillKind ?? ''}|${prefillImageUrl ?? ''}`;
	/** What the post will say; empty while a template is still untouched. */
	const written = withoutEmptyFields(
		content,
		FLAT_INFO.map(({ id }) => tInfo(`${id}.text`)),
	);
	const hasDraft = Boolean(written || imageUrl || queueEditId);

	// Whatever was wrong with the last attempt, the next change is a new one.
	const changing =
		<T>(set: (value: T) => void) =>
		(value: T): void => {
			set(value);
			setError(null);
		};

	function reset(): void {
		setContent('');
		setChosenKind(null);
		setImageUrl(null);
		setAppointment(null);
		setPinned(false);
	}

	const createButtonRef = useRef<HTMLButtonElement | null>(null);
	useEffect(() => {
		if (!composerOpen) return;
		function onKey(e: KeyboardEvent): void {
			if (e.key === 'Escape' && content.length === 0 && !imageUrl) {
				setComposerOpen(false);
				setError(null);
				setNotice(null);
			}
		}
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [composerOpen, content, imageUrl, setNotice]);

	// On send error: focus back into the text field (the disabled send button took it away).
	useEffect(() => {
		if (error && composerOpen && document.activeElement === document.body) {
			textareaRef.current?.focus({ preventScroll: true });
		}
	}, [error, composerOpen]);

	function closeComposer(): void {
		if (submittingRef.current) return;
		// A template nobody filled in is no draft.
		if (!hasDraft) reset();
		setComposerOpen(false);
		setError(null);
		setNotice(null);
	}

	useEffect(() => {
		if (prefillContent || prefillKind || prefillImageUrl) {
			setDraftHydrated(true);
			return;
		}
		const draft = readDraft<{
			content?: string;
			kind?: AnnouncementKind;
			imageUrl?: string | null;
			appointment?: Appointment;
			pinned?: boolean;
			queueEditId?: string;
		}>(draftKey);
		if (!draft) {
			setDraftHydrated(true);
			return;
		}
		if (draft?.content) {
			setContent(draft.content);
		}
		if (draft.kind && draft.kind !== 'info') setChosenKind(draft.kind);
		if (draft.appointment) setAppointment(draft.appointment);
		if (draft.pinned) setPinned(true);
		if (draft && 'imageUrl' in draft) setImageUrl(draft.imageUrl ?? null);
		if (draft?.queueEditId) {
			setQueueEditId(draft.queueEditId);
		}
		setDraftHydrated(true);
	}, [draftKey, prefillContent, prefillImageUrl, prefillKind]);

	useEffect(() => {
		if (!prefillContent && !prefillKind && !prefillImageUrl) return;
		if (appliedPrefillRef.current === prefillKey) return;
		appliedPrefillRef.current = prefillKey;
		if (prefillContent) setContent(prefillContent.slice(0, CONTENT_MAX));
		if (prefillKind) setChosenKind(prefillKind);
		if (prefillImageUrl) setImageUrl(prefillImageUrl);
		setComposerOpen(true);
		// Take the prefill only once: otherwise the composer reopens after cancel and reload.
		const url = new URL(window.location.href);
		for (const name of ['content', 'kind', 'imageUrl']) url.searchParams.delete(name);
		window.history.replaceState(window.history.state, '', url);
	}, [prefillContent, prefillImageUrl, prefillKey, prefillKind]);

	// The start page asks for one of the templates; a draft that is still there goes first.
	useEffect(() => {
		if (!prefillInfo || !draftHydrated || appliedInfoRef.current) return;
		appliedInfoRef.current = true;
		if (!hasDraft) {
			setContent(tInfo(`${prefillInfo}.text`));
			setPinned(true);
		}
		setComposerOpen(true);
		const url = new URL(window.location.href);
		url.searchParams.delete('info');
		window.history.replaceState(window.history.state, '', url);
	}, [prefillInfo, draftHydrated, hasDraft, tInfo]);

	useEffect(() => {
		if (!draftHydrated) return;
		writeDraft(draftKey, {
			content,
			kind: chosenKind ?? 'info',
			imageUrl,
			queueEditId,
			...(appointment ? { appointment } : {}),
			...(pinned ? { pinned } : {}),
		});
	}, [appointment, chosenKind, content, draftHydrated, draftKey, imageUrl, pinned, queueEditId]);

	async function clearEditedQueueItem(): Promise<boolean> {
		if (!queueEditId) return true;
		if (!(await removeQueuedAction(queueEditId))) return false;
		setQueueEditId(null);
		return true;
	}

	/** The post stands on its own; without its calendar entry it offers to try that part again. */
	async function enterAppointment(text: string, at: Appointment): Promise<void> {
		if (await addToCalendar(text, at)) {
			toast.success(render({ key: 'pinboard.notices.publishedWithDate' }));
			return;
		}
		toast.error(render({ key: 'pinboard.errors.appointmentFailed' }), {
			action: {
				label: render({ key: 'shell.errorPage.tryAgain' }),
				onAction: () => void enterAppointment(text, at),
			},
		});
	}

	async function submit(): Promise<void> {
		const text = withAppointment(written, appointment);
		if (!written) {
			textareaRef.current?.focus();
			return;
		}
		if (text.length > CONTENT_MAX) {
			setError(announcementCreateError('content_invalid'));
			return;
		}
		if (submittingRef.current) return;
		// The edited queue entry may have been synced meanwhile; a new create would duplicate it.
		const block = queueEditId ? queueEditBlock(queueEditId) : null;
		if (block === 'unclear') {
			setError({ key: 'offline.state.reviewRequired' });
			return;
		}
		if (block) {
			setQueueEditId(null);
			reset();
			setComposerOpen(false);
			removeDraft(draftKey);
			setError(null);
			setNotice({ key: 'pinboard.errors.queueEditAlreadySent' });
			void load();
			return;
		}
		if (submittingRef.current) return;
		submittingRef.current = true;
		setSubmitting(true);
		setError(null);
		setNotice(null);
		// A pending image token from a failed upload is retried here; offline it stays for the replay.
		const image = await resolveSubmitImage(imageUrl, identity.memberId, navigator.onLine);
		if (!image) {
			setError({ key: 'pinboard.errors.imageUploadFailed' });
			setSubmitting(false);
			submittingRef.current = false;
			return;
		}
		const finalImageUrl = image.url;
		if (finalImageUrl !== imageUrl) setImageUrl(finalImageUrl);
		const fingerprint = JSON.stringify({ text, imageUrl: finalImageUrl, kind, pinned });
		const idempotencyKey = resolveIdempotencyKey(
			announcementIdempotencyKeyRef.current,
			fingerprint,
		);
		if (!idempotencyKey) {
			setError({ key: 'pinboard.errors.postKeyUnavailable' });
			setSubmitting(false);
			submittingRef.current = false;
			return;
		}
		announcementIdempotencyKeyRef.current = { fingerprint, key: idempotencyKey };
		try {
			const res = await apiFetch<AnnouncementWriteResponse>(
				`/api/wg/${encodedShareCode}/announcements`,
				{
					method: 'POST',
					memberId: identity.memberId,
					headers: { 'Idempotency-Key': idempotencyKey },
					body: JSON.stringify({
						content: text,
						imageUrl: finalImageUrl,
						kind,
						...(pinned ? { pinned } : {}),
					}),
				},
			);
			if (!res.ok) {
				if (shouldReleaseIdempotencyKey(res.status, res.error)) {
					announcementIdempotencyKeyRef.current = null;
				}
				if (res.status === 0 && appointment) {
					setError({ key: 'pinboard.errors.appointmentOffline' });
					return;
				}
				if (res.status === 0) {
					const queued = createQueuedAnnouncement({
						wgId: wg.id,
						shareCode: wg.shareCode,
						memberId: identity.memberId,
						idempotencyKey,
						content: text,
						kind,
						pinned,
						imageUrl: finalImageUrl,
					});
					if ((await enqueueOfflineAction(queued)) === 0) {
						setError({ key: 'pinboard.errors.queueBlocked' });
						return;
					}
					announcementIdempotencyKeyRef.current = null;
					refreshCount();
					if (!(await clearEditedQueueItem())) {
						setError({ key: 'pinboard.errors.draftCleanupFailedOffline' });
						return;
					}
					reset();
					setComposerOpen(false);
					removeDraft(draftKey);
					setNotice({ key: 'pinboard.notices.savedOffline' });
					return;
				}
				setError(announcementCreateError(res.error));
				return;
			}
			const created = res.data.announcement;
			announcementIdempotencyKeyRef.current = null;
			reset();
			if (!(await clearEditedQueueItem())) {
				setError({ key: 'pinboard.errors.draftCleanupFailed' });
				return;
			}
			removeDraft(draftKey);
			setComposerOpen(false);
			const warning = deliveryWarning(res.data.warning);
			if (warning) toast.info(render(warning));
			else if (!appointment) toast.success(render({ key: 'pinboard.notices.published' }));
			if (appointment) void enterAppointment(written, appointment);
			// Its author sees it at once, not as a new post of somebody; the reload fills in the rest.
			commitItems([
				{ ...created, reactionCounts: {}, myReactions: [], takers: [], comments: [] },
				...itemsRef.current.filter(({ id }) => id !== created.id),
			]);
			void load().then(() => scrollToAnnouncement(created.id));
		} finally {
			submittingRef.current = false;
			setSubmitting(false);
		}
	}

	return {
		open: composerOpen,
		setOpen: setComposerOpen,
		buttonRef: createButtonRef,
		textareaRef,
		submitting,
		hasDraft,
		kind,
		setKind: changing(setChosenKind),
		content,
		setContent: changing(setContent),
		written,
		pinned,
		setPinned: changing(setPinned),
		imageUrl,
		setImageUrl: changing(setImageUrl),
		appointment,
		setAppointment: changing(setAppointment),
		error,
		close: closeComposer,
		submit,
	};
}
