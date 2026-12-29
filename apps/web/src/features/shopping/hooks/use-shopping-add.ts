import { useLocale } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useStableCallback } from '@/core/hooks/use-stable-callback';
import { isReadOnlyMode } from '@/core/http/error-codes';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import type { NotificationWarning } from '@/core/notifications/notification-warning';
import { buildDraftKey, readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import {
	enqueueOfflineAction,
	isOfflineActionQueued,
	removeQueuedAction,
} from '@/core/offline/offline-client';
import { createQueuedShoppingItem } from '@/core/offline/offline-queue';
import type { PendingOverlay } from '@/core/sync/use-synced-collection';
import { NAME_MAX } from '@/features/shopping/components/constants';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import { shoppingAddError, shoppingDuplicateError } from '@/features/shopping/shopping-errors';
import { typedItems } from '@/features/shopping/shopping-paste';
import { TEMP_ITEM_ID_PREFIX } from '@/features/shopping/shopping-view';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import posthog from '@/shared/lib/analytics';

type ShoppingCreateResponse = { item: ShoppingItem; warning: NotificationWarning };

/** What became of an add; an entry queued offline counts as saved. */
export type AddOutcome = 'saved' | 'duplicate' | 'failed';

interface UseShoppingAddOptions {
	wg: { id: string; shareCode: string };
	identity: { memberId: string };
	prefillName: string | null;
	/** Items on the list as this device sees it; an empty list makes the next add the WG's first. */
	itemCount: number;
	/** The list has loaded; before that (or after a failed load) an empty list says nothing. */
	listReady: boolean;
	commitItems: (update: (current: ShoppingItem[]) => ShoppingItem[]) => void;
	/** Unconfirmed rows; polls must not overwrite them. */
	pending: PendingOverlay<ShoppingItem>;
	load: (silent?: boolean, afterMutation?: boolean) => Promise<void>;
	refreshCount: () => void;
	setAddNotice: (notice: Message | null) => void;
	/** 409: name of the item that is already open on the list. */
	onDuplicate: (name: string) => void;
	/** An item joined the list, and once more with its final id; lets the page show where. */
	onAdded: (id: string) => void;
}

/** Input field, draft (including an offline entry being edited) and adding items. */
export function useShoppingAdd({
	wg,
	identity,
	prefillName,
	itemCount,
	listReady,
	commitItems,
	pending,
	load,
	refreshCount,
	setAddNotice,
	onDuplicate,
	onAdded,
}: UseShoppingAddOptions) {
	const locale = useLocale() as Locale;
	const toast = useToast();
	const render = useMessage();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const [newName, setNewName] = useState('');
	const [addError, setAddError] = useState<Message | null>(null);
	const [adding, setAdding] = useState(false);
	/** Name of the suggestion that was saved last, for screen readers: the row itself says it all. */
	const [addedSuggestion, setAddedSuggestion] = useState<string | null>(null);
	const [queueEditId, setQueueEditId] = useState<string | null>(null);
	const [draftHydrated, setDraftHydrated] = useState(false);
	const addingRef = useRef(false);
	const firstItemSentRef = useRef(false);
	const inFlightRef = useRef<Promise<void> | null>(null);
	const inFlightTextRef = useRef<string | null>(null);
	const addIdempotencyKeyRef = useRef<PendingIdempotentRequest | null>(null);
	const nameValueRef = useRef('');
	/** The text came as one piece, so its commas do not separate items. */
	const asOneRef = useRef(false);
	const appliedPrefillRef = useRef<string | null>(null);
	const draftKey = buildDraftKey(wg.shareCode, identity.memberId, 'shopping');

	useEffect(() => {
		if (prefillName) {
			setDraftHydrated(true);
			return;
		}
		const draft = readDraft<{ name?: string; quantity?: string; queueEditId?: string }>(draftKey);
		if (draft?.name) setNewName(draft.quantity ? `${draft.quantity} ${draft.name}` : draft.name);
		if (draft?.queueEditId) setQueueEditId(draft.queueEditId);
		setDraftHydrated(true);
	}, [draftKey, prefillName]);

	/** Text handed over from elsewhere replaces the field and the queued edit it may hold. */
	const prefill = useStableCallback((text: string): void => {
		asOneRef.current = true;
		setNewName(text.slice(0, NAME_MAX));
		setQueueEditId(null);
	});

	useEffect(() => {
		if (!prefillName) return;
		if (appliedPrefillRef.current === prefillName) return;
		appliedPrefillRef.current = prefillName;
		prefill(prefillName);
	}, [prefillName, prefill]);

	useEffect(() => {
		// While a create is in flight the field is empty; the stored draft keeps the submitted text
		// until the request settles, so a reload or a killed tab does not lose the item.
		if (!draftHydrated || adding) return;
		writeDraft(draftKey, { name: newName, queueEditId });
	}, [adding, draftHydrated, draftKey, newName, queueEditId]);

	useEffect(() => {
		nameValueRef.current = newName;
	}, [newName]);

	async function clearEditedQueueItem(): Promise<boolean> {
		if (!queueEditId) return true;
		if (!(await removeQueuedAction(queueEditId))) return false;
		setQueueEditId(null);
		return true;
	}

	/** Suggestions pass their text directly; only input from the field clears the field afterwards. */
	async function add(text?: string, amount: string | null = null): Promise<AddOutcome> {
		const fromInput = text === undefined;
		const submittedName = text ?? newName;
		// Double Enter or double tap on the same text: it is already running, and a second attempt
		// would only hit the duplicate check and show an error for an item that was saved. Anything
		// else waits for its turn instead of being dropped.
		// Its outcome belongs to the first call, so this one reports nothing as saved.
		if (addingRef.current && submittedName === inFlightTextRef.current) return 'failed';
		// Remember the waiting input too: another Enter on the same text would otherwise be sent
		// a second time after the wait and hit the duplicate check.
		inFlightTextRef.current = submittedName;
		while (addingRef.current && inFlightRef.current) await inFlightRef.current;
		// A suggestion carries a complete item name ("7 Up"), so only typed input is split into amount and name.
		const { name, quantity } = fromInput
			? parseShoppingInput(submittedName, locale)
			: { name: submittedName.trim(), quantity: amount };
		if (name.length === 0) return 'failed';
		// The edited queue entry may have been synced meanwhile; a new create would duplicate it.
		if (fromInput && queueEditId && !isOfflineActionQueued(queueEditId)) {
			setQueueEditId(null);
			setNewName('');
			removeDraft(draftKey);
			setAddError(null);
			setAddNotice({ key: 'shopping.add.queueEditAlreadySent' });
			void load(true);
			return 'failed';
		}
		addingRef.current = true;
		inFlightTextRef.current = submittedName;
		let release: () => void = () => {};
		inFlightRef.current = new Promise<void>((resolve) => {
			release = resolve;
		});
		setAdding(true);
		setAddError(null);
		setAddNotice(null);
		// Read before the optimistic row joins the list: the WG's first item, as this device sees it.
		const isFirstItem = listReady && itemCount === 0 && !firstItemSentRef.current;
		const fingerprint = JSON.stringify({ name, quantity });
		const idempotencyKey = resolveIdempotencyKey(addIdempotencyKeyRef.current, fingerprint);
		if (!idempotencyKey) {
			setAddError({ key: 'shopping.add.keyUnavailable' });
			addingRef.current = false;
			inFlightRef.current = null;
			inFlightTextRef.current = null;
			release();
			setAdding(false);
			return 'failed';
		}
		addIdempotencyKeyRef.current = { fingerprint, key: idempotencyKey };
		// Clear the field right away; restore it below on failure (only if it is still empty).
		let saved = false;
		if (fromInput) {
			nameValueRef.current = '';
			setNewName('');
		}
		// The item shows up at once; on success the row is replaced in place by the saved one,
		// on failure it disappears again (the error shows below the list).
		const tempId = `${TEMP_ITEM_ID_PREFIX}${idempotencyKey}`;
		const tempItem: ShoppingItem = {
			id: tempId,
			addedByMemberId: identity.memberId,
			name,
			quantity,
			boughtAt: null,
			boughtByMemberId: null,
			createdAt: new Date().toISOString(),
		};
		pending.set(tempItem);
		commitItems((prev) => [tempItem, ...prev]);
		onAdded(tempId);
		const settleTemp = (replacement: ShoppingItem | null): void => {
			pending.delete(tempId);
			commitItems((prev) => {
				if (replacement && prev.some((i) => i.id === replacement.id)) {
					return prev.filter((i) => i.id !== tempId);
				}
				return replacement
					? prev.map((i) => (i.id === tempId ? replacement : i))
					: prev.filter((i) => i.id !== tempId);
			});
		};
		try {
			const res = await apiFetch<ShoppingCreateResponse>(`/api/wg/${encodedShareCode}/shopping`, {
				method: 'POST',
				memberId: identity.memberId,
				headers: { 'Idempotency-Key': idempotencyKey },
				body: JSON.stringify({ name, quantity: quantity ?? undefined }),
			});
			if (!res.ok) {
				const retryableResponse =
					res.status === 429 || res.status >= 500 || res.error === 'idempotency_response_pending';
				if (shouldReleaseIdempotencyKey(res.status, res.error)) addIdempotencyKeyRef.current = null;
				if (res.status === 0) {
					const queued = createQueuedShoppingItem({
						wgId: wg.id,
						shareCode: wg.shareCode,
						memberId: identity.memberId,
						idempotencyKey,
						name,
						quantity,
					});
					if ((await enqueueOfflineAction(queued)) === 0) {
						settleTemp(null);
						setAddError({ key: 'shopping.add.queueBlocked' });
						return 'failed';
					}
					addIdempotencyKeyRef.current = null;
					refreshCount();
					if (fromInput && !(await clearEditedQueueItem())) {
						setAddError({ key: 'shopping.add.draftCleanupFailedOffline' });
						return 'saved';
					}
					settleTemp({ ...tempItem, id: queued.id, createdAt: queued.createdAt });
					saved = true;
					onAdded(queued.id);
					if (fromInput && nameValueRef.current === '') removeDraft(draftKey);
					return 'saved';
				}
				settleTemp(null);
				const duplicate = res.status === 409 && res.error === 'shopping_item_duplicate';
				setAddError(
					duplicate
						? shoppingDuplicateError(name, Boolean(quantity))
						: // The middleware rejects 429 and read-only mode before any processing: nothing was saved.
							retryableResponse && res.status !== 429 && !isReadOnlyMode(res.error)
							? { key: 'shopping.add.retryHint' }
							: shoppingAddError(res.error),
				);
				// The message shows at once; the refresh behind it can be slow.
				if (duplicate) {
					// Nothing was lost: the item is on the list, and only an amount is left to enter there.
					if (fromInput && !quantity) {
						saved = true;
						if (nameValueRef.current === '') removeDraft(draftKey);
					}
					await load(true);
					onDuplicate(name);
				}
				if (retryableResponse) await load(true);
				return duplicate ? 'duplicate' : 'failed';
			}
			addIdempotencyKeyRef.current = null;
			if (isFirstItem) {
				firstItemSentRef.current = true;
				posthog.capture('first_shopping_item_added');
			}
			settleTemp(res.data.item ?? null);
			if (fromInput && !(await clearEditedQueueItem())) {
				setAddError({ key: 'shopping.add.draftCleanupFailed' });
				return 'saved';
			}
			saved = true;
			if (res.data.item) onAdded(res.data.item.id);
			if (!fromInput) setAddedSuggestion(name);
			if (fromInput && nameValueRef.current === '') removeDraft(draftKey);
			const warning = res.data.warning;
			if (warning) {
				toast.info(
					render({
						key:
							warning === 'notification_delivery_failed'
								? 'shopping.add.deliveryFailed'
								: 'shopping.add.deliveryUnknown',
					}),
				);
			}
			void load(true, true);
			return 'saved';
		} finally {
			// No placeholder row may stay behind, not even after an exception.
			if (pending.has(tempId)) settleTemp(null);
			if (fromInput && !saved && nameValueRef.current === '') {
				nameValueRef.current = submittedName;
				setNewName(submittedName);
			}
			addingRef.current = false;
			inFlightRef.current = null;
			inFlightTextRef.current = null;
			release();
			setAdding(false);
		}
	}

	// Stable identities let the memoized field skip page renders: a render that lands between the
	// browser writing typed text and React's input listener would reset the controlled value.
	const changeName = useStableCallback((value: string, asOne?: boolean): void => {
		const next = value.replace(/^\s+/, '');
		// An empty field starts over: what is typed next did not come as one piece.
		asOneRef.current = asOne === true || (nameValueRef.current !== '' && asOneRef.current);
		nameValueRef.current = next;
		setNewName(next);
		// The message was about the text before.
		setAddError(null);
	});
	/**
	 * Several items typed in one go. From the first one that fails on they return to the field, in
	 * front of what was typed meanwhile, and so do amounts for items that are already on the list.
	 */
	async function addEach(items: string[]): Promise<void> {
		changeName('');
		const left: string[] = [];
		let duplicate: string | null = null;
		for (const [index, item] of items.entries()) {
			const { name, quantity } = parseShoppingInput(item, locale);
			const outcome = await add(name, quantity);
			if (outcome === 'failed') {
				left.push(...items.slice(index));
				duplicate = null;
				break;
			}
			if (outcome !== 'duplicate' || !quantity) continue;
			left.push(item);
			duplicate ??= name;
		}
		if (left.length === 0) return;
		// The items behind it took the message away.
		if (duplicate) setAddError(shoppingDuplicateError(duplicate, true));
		nameValueRef.current = [...left, nameValueRef.current].filter(Boolean).join('; ');
		setNewName(nameValueRef.current);
	}
	const submit = useStableCallback((): void => {
		// A queued entry that is being edited stays one entry.
		const items = queueEditId || asOneRef.current ? [] : typedItems(newName, locale);
		void (items.length > 1 ? addEach(items) : add());
	});
	/** The item the message pointed to is ticked off or gone, or has got the amount asked for. */
	const clearDuplicate = useStableCallback((changed: boolean): void => {
		if (!addError?.key.startsWith('shopping.errors.duplicate')) return;
		if (changed) changeName(typedItems(newName, locale).slice(1).join('; '));
		else setAddError(null);
	});

	return {
		newName,
		changeName,
		prefill,
		submit,
		adding,
		addError,
		clearDuplicate,
		add,
		addedSuggestion,
	};
}
