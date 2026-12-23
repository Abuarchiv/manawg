'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { SheetBar } from '@/components/wg/SheetBar';
import { mutationError } from '@/core/http/error-codes';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import {
	coerceCategory,
	INVENTORY_UNITS,
	type InventoryItemDto,
	type InventoryMutationItemDto,
	type InventoryUnit,
	NEW_STOCK,
	normalizeForMatch,
	parseQuantityText,
	quantityInputText,
} from '@/features/inventory/inventory';
import { useQuantityText } from '@/features/inventory/use-quantity-text';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { type InventoryDraft, InventoryFormFields } from './InventoryFormFields';

interface InventoryFormDrawerProps {
	open: boolean;
	shareCode: string;
	memberId: string;
	/** The item to edit; without one the form creates a new item. */
	initial?: InventoryEditorItem | null;
	/** Existing items, for the duplicate-name hint (the server enforces it too). */
	items: InventoryItemDto[];
	onClose: () => void;
	onSaved: (item?: InventoryMutationItemDto, deletedId?: string) => void;
}

type InventoryEditorItem = Pick<
	InventoryItemDto,
	'id' | 'name' | 'quantity' | 'unit' | 'threshold' | 'category' | 'updatedAt'
>;

const SAVE_SUBJECT: Message = { key: 'inventory.save.subject' };
const SAVE_FALLBACK: Message = { key: 'inventory.save.fallback' };

function coerceUnit(value: string | undefined): InventoryUnit {
	return INVENTORY_UNITS.find((unit) => unit === value) ?? 'piece';
}

/** The form's texts for a stored item or an empty new one. */
function toDraft(from: InventoryEditorItem | null, locale: Locale): InventoryDraft {
	const stored = from ?? NEW_STOCK;
	return {
		name: from?.name ?? '',
		quantityText: quantityInputText(stored.quantity, locale),
		thresholdText: quantityInputText(stored.threshold, locale),
		unit: coerceUnit(from?.unit),
		category: coerceCategory(from?.category),
	};
}

const toValues = (draft: InventoryDraft) => ({
	name: draft.name.trim(),
	quantity: parseQuantityText(draft.quantityText),
	unit: draft.unit,
	threshold: parseQuantityText(draft.thresholdText),
	category: draft.category,
});

export function InventoryFormDrawer({
	open,
	shareCode,
	memberId,
	initial = null,
	items,
	onClose,
	onSaved,
}: InventoryFormDrawerProps) {
	const t = useTranslations('inventory.form');
	const render = useMessage();
	const quantityLabel = useQuantityText();
	const locale = useLocale() as Locale;
	const toast = useToast();
	const encodedShareCode = encodeURIComponent(shareCode);
	const [draft, setDraft] = useState(() => toDraft(null, locale));
	/** The state the edit started from; a version conflict replaces it with the server's. */
	const [baseline, setBaseline] = useState<InventoryEditorItem | null>(null);
	const [saving, setSaving] = useState(false);
	const [conflictNeedsReload, setConflictNeedsReload] = useState(false);
	const [discardOpen, setDiscardOpen] = useState(false);
	const [nameError, setNameError] = useState<Message | null>(null);
	const [serverError, setServerError] = useState<Message | null>(null);
	const alertRef = useRef<HTMLDivElement>(null);
	const createRequestRef = useRef<PendingIdempotentRequest | null>(null);
	const isEdit = initial !== null;
	const startRef = useRef(initial);

	useEffect(() => {
		startRef.current = initial;
	}, [initial]);

	useEffect(() => {
		if (!open) return;
		const start = startRef.current;
		setBaseline(start);
		setDraft(toDraft(start, locale));
		setConflictNeedsReload(false);
		setNameError(null);
		setServerError(null);
	}, [open, locale]);

	// The error sits outside the scrolling area; focus it so keyboard and screen-reader users find it.
	useEffect(() => {
		if (serverError) alertRef.current?.focus({ preventScroll: true });
	}, [serverError]);

	function requestClose(): void {
		if (saving) return;
		const start = toValues(toDraft(baseline ?? initial, locale));
		if (JSON.stringify(toValues(draft)) !== JSON.stringify(start)) setDiscardOpen(true);
		else onClose();
	}

	async function save(): Promise<void> {
		if (saving) return;
		const { name, quantity, unit, threshold, category } = toValues(draft);
		if (name.length === 0) {
			setNameError({ key: 'inventory.save.nameRequired' });
			setServerError(null);
			return;
		}
		const current = baseline ?? initial;
		// An edit that keeps its own name is never flagged, so old duplicates stay editable.
		const key = normalizeForMatch(name);
		const duplicate =
			(!isEdit || key !== normalizeForMatch(current?.name ?? '')) &&
			items.find((other) => other.id !== current?.id && normalizeForMatch(other.name) === key);
		if (duplicate) {
			setNameError({
				key: 'inventory.save.exists',
				values: {
					name: duplicate.name,
					quantity: quantityLabel(duplicate.quantity, duplicate.unit),
				},
			});
			setServerError(null);
			return;
		}
		// An edit sends only the fields that changed, so it never resets one a housemate saved
		// meanwhile. A name/threshold-only edit must not carry the version check either: it
		// would 409 whenever a housemate tapped +/- since the form was opened.
		const edited = isEdit ? current : null;
		const quantityChanged = !edited || quantity !== edited.quantity;
		const body = {
			...(!edited || name !== edited.name ? { name } : {}),
			...(!edited || unit !== coerceUnit(edited.unit) ? { unit } : {}),
			...(!edited || threshold !== edited.threshold ? { threshold } : {}),
			...(!edited || category !== coerceCategory(edited.category) ? { category } : {}),
			...(quantityChanged ? { quantity } : {}),
			...(edited && quantityChanged
				? { expectedQuantity: edited.quantity, expectedUpdatedAt: edited.updatedAt }
				: {}),
		};
		if (edited && Object.keys(body).length === 0) {
			onClose();
			return;
		}
		setSaving(true);
		setNameError(null);
		setServerError(null);
		const fingerprint = JSON.stringify(body);
		const idempotencyKey = isEdit
			? null
			: resolveIdempotencyKey(createRequestRef.current, fingerprint);
		if (!isEdit && !idempotencyKey) {
			setSaving(false);
			setServerError({ key: 'inventory.save.keyUnavailable' });
			return;
		}
		if (idempotencyKey) createRequestRef.current = { fingerprint, key: idempotencyKey };
		const res =
			isEdit && current
				? await apiFetch<{ item: InventoryMutationItemDto }>(
						`/api/wg/${encodedShareCode}/inventory/${encodeURIComponent(current.id)}`,
						{ method: 'PATCH', memberId, body: JSON.stringify(body) },
					)
				: await apiFetch<{ item: InventoryMutationItemDto }>(
						`/api/wg/${encodedShareCode}/inventory`,
						{
							method: 'POST',
							memberId,
							headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
							body: JSON.stringify(body),
						},
					);
		if (res.ok) {
			setSaving(false);
			if (!isEdit) createRequestRef.current = null;
			onSaved(res.data.item);
			toast.success(render({ key: isEdit ? 'inventory.save.updated' : 'inventory.save.saved' }));
			onClose();
		} else if (isEdit && current && res.status === 404 && res.error === 'item_not_found') {
			setSaving(false);
			onSaved(undefined, current.id);
			setConflictNeedsReload(true);
			setServerError({ key: 'inventory.save.removedMeanwhile' });
		} else if (res.error === 'inventory_item_duplicate') {
			setSaving(false);
			if (!isEdit) createRequestRef.current = null;
			setNameError({ key: 'inventory.save.existsServer' });
		} else if (isEdit && current && res.error === 'version_conflict') {
			const refreshed = await apiFetch<{ items: InventoryItemDto[] }>(
				`/api/wg/${encodedShareCode}/inventory`,
				{ memberId },
			);
			setSaving(false);
			const latest = refreshed.ok
				? (refreshed.data.items.find((item) => item.id === current.id) ?? null)
				: null;
			if (!latest) {
				onSaved(undefined, refreshed.ok ? current.id : undefined);
				setConflictNeedsReload(true);
				setServerError({ key: 'inventory.save.reloadFailed' });
				return;
			}
			onSaved(latest);
			setBaseline(latest);
			// Keep what the user typed; only the quantity and untouched fields follow the server state.
			const before = toDraft(current, locale);
			const after = toDraft(latest, locale);
			setDraft((typed) => ({
				name: name === current.name ? after.name : typed.name,
				quantityText: after.quantityText,
				unit: typed.unit === before.unit ? after.unit : typed.unit,
				thresholdText: threshold === current.threshold ? after.thresholdText : typed.thresholdText,
				category: typed.category === before.category ? after.category : typed.category,
			}));
			setConflictNeedsReload(false);
			setServerError({ key: 'inventory.save.changedMeanwhile' });
		} else if (!isEdit && res.status > 0 && res.status < 500 && res.error !== 'name_invalid') {
			setSaving(false);
			if (shouldReleaseIdempotencyKey(res.status, res.error)) createRequestRef.current = null;
			setServerError(mutationError(SAVE_SUBJECT, res.error, {}, SAVE_FALLBACK));
		} else if (res.error === 'name_invalid') {
			setSaving(false);
			if (!isEdit) createRequestRef.current = null;
			setNameError({ key: 'inventory.save.nameInvalid' });
		} else {
			setSaving(false);
			setServerError(mutationError(SAVE_SUBJECT, res.error, {}, SAVE_FALLBACK));
		}
	}

	return (
		<>
			<Drawer
				open={open}
				onOpenChange={(next) => {
					if (!next) requestClose();
				}}
			>
				<DrawerContent>
					<SheetBar title={isEdit ? t('titleEdit') : t('titleNew')} />
					<form
						// The field's own message is translated and stays on screen.
						noValidate
						onSubmit={(event) => {
							event.preventDefault();
							void save();
						}}
						className="flex min-h-0 flex-col"
					>
						<div className="flex min-h-0 flex-col overflow-y-auto px-5 pb-5">
							<InventoryFormFields
								draft={draft}
								quantity={parseQuantityText(draft.quantityText)}
								threshold={parseQuantityText(draft.thresholdText)}
								isNew={!isEdit}
								nameError={nameError}
								disabled={saving || conflictNeedsReload}
								onChange={(patch) => {
									setDraft((current) => ({ ...current, ...patch }));
									if (patch.name !== undefined) setNameError(null);
								}}
							/>
						</div>
						{serverError && (
							<div className="shrink-0 px-5 pb-3">
								<Alert
									ref={alertRef}
									id="inventory-save-error"
									variant="destructive"
									tabIndex={-1}
									className="outline-none"
								>
									<AlertDescription>{render(serverError)}</AlertDescription>
								</Alert>
							</div>
						)}
						<DrawerFooter className="pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
							<Button
								type="submit"
								size="lg"
								disabled={saving || conflictNeedsReload}
								aria-busy={saving}
							>
								{saving && <Spinner aria-hidden />}
								{saving ? t('saving') : t('save')}
							</Button>
						</DrawerFooter>
					</form>
				</DrawerContent>
			</Drawer>
			<AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
				<AlertDialogContent className="w-[calc(100%-2rem)]">
					<AlertDialogHeader>
						<AlertDialogTitle>{t('discardTitle')}</AlertDialogTitle>
						<AlertDialogDescription>{t('discardDescription')}</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel className="min-h-11">{t('keepEditing')}</AlertDialogCancel>
						<AlertDialogAction
							variant="destructive"
							className="min-h-11"
							onClick={() => {
								setDiscardOpen(false);
								onClose();
							}}
						>
							{t('discard')}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
