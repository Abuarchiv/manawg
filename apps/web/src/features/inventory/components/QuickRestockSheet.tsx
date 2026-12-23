'use client';

import { Check, Plus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
	Drawer,
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
} from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { ThingPhoto } from '@/components/ui/thing';
import { SheetBar } from '@/components/wg/SheetBar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import {
	clampQuantity,
	type InventoryItemDto,
	type InventoryMutationItemDto,
	quickRestockCandidates,
	restockAmount,
} from '@/features/inventory/inventory';
import { restockItem } from '@/features/inventory/restock-request';
import { useQuantityText } from '@/features/inventory/use-quantity-text';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { groceryThing } from '@/shared/things';
import { hop } from './shelf-motion';

interface QuickRestockSheetProps {
	open: boolean;
	items: InventoryItemDto[];
	shareCode: string;
	memberId: string;
	onClose: () => void;
	onChanged: (item?: InventoryMutationItemDto, deletedId?: string) => void;
}

/** Putting the shopping away: one tap per item brings its stock back above the minimum. */
export function QuickRestockSheet({
	open,
	items,
	shareCode,
	memberId,
	onClose,
	onChanged,
}: QuickRestockSheetProps) {
	const t = useTranslations('inventory.quick');
	const render = useMessage();
	const quantityText = useQuantityText();
	const locale = useLocale() as Locale;
	const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
	/** Put away in this round: the row calms down, so what is still in the bag stands out. */
	const [done, setDone] = useState<ReadonlySet<string>>(new Set());
	const [error, setError] = useState<Message | null>(null);
	const restockRequestKeysRef = useRef(new Map<string, string>());
	const toast = useToast();
	const takeBackToast = useRef<(() => void) | null>(null);
	const openRef = useRef(open);
	useEffect(() => {
		openRef.current = open;
		return () => {
			openRef.current = false;
		};
	}, [open]);

	// The row order is frozen while the sheet is open (quantities stay live), so rows do not jump after a tap.
	const [order, setOrder] = useState<string[] | null>(null);
	if (open && order === null) {
		setOrder(quickRestockCandidates(items, locale).map((item) => item.id));
		setDone(new Set());
		setError(null);
	} else if (!open && order !== null) setOrder(null);
	const sorted = (order ?? []).flatMap((id) => items.find((item) => item.id === id) ?? []);

	/** Nobody has to wait for an answer before closing: a late refusal still has to be seen. */
	function fail(message: Message): void {
		if (openRef.current) setError(message);
		else takeBackToast.current = toast.error(render(message));
	}

	async function quickRestock(item: InventoryItemDto): Promise<void> {
		if (pending.has(item.id)) return;
		setPending((ids) => new Set([...ids, item.id]));
		setError(null);
		takeBackToast.current?.();
		const outcome = await restockItem({
			shareCode,
			memberId,
			item,
			keys: restockRequestKeysRef.current,
		});
		setPending((ids) => new Set([...ids].filter((id) => id !== item.id)));
		if (outcome.kind === 'ok') {
			setDone((ids) => new Set([...ids, item.id]));
			onChanged(outcome.item);
			haptic('light');
			hop(document.getElementById(`quick-photo-${item.id}`));
		} else if (outcome.kind === 'gone') {
			onChanged(undefined, item.id);
			fail({ key: 'inventory.quick.gone', values: { name: item.name } });
		} else {
			fail(outcome.message);
		}
	}

	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<DrawerContent>
				<SheetBar title={t('title')} />
				{error && (
					<p role="alert" className="px-5 pb-3 text-center text-sm text-destructive-text">
						{render(error)}
					</p>
				)}
				<div className="min-h-0 overflow-x-clip overflow-y-auto">
					<DrawerDescription className="px-8 pb-3 text-center">
						{t('description')}
					</DrawerDescription>
					<ul className="flex flex-col">
						{sorted.map((item) => {
							const amount = restockAmount(item);
							const amountText = quantityText(amount, item.unit);
							const stockText = quantityText(item.quantity, item.unit);
							const busy = pending.has(item.id);
							const isDone = done.has(item.id);
							return (
								<li key={item.id} className="shrink-0">
									<SwipeRow
										className="[--background:var(--popover)]"
										right={
											busy
												? undefined
												: {
														icon: Plus,
														label: amountText,
														onCommit: () => void quickRestock(item),
													}
										}
									>
										{/* The button moves below the text at large font sizes instead of squeezing the name. */}
										<div className="flex min-h-18 flex-wrap items-center justify-end gap-x-1.5 gap-y-1 px-[min(1.25rem,6vw)] py-2">
											<span
												id={`quick-photo-${item.id}`}
												aria-hidden
												className="-ml-2 flex w-[56px] shrink-0 justify-center"
											>
												<ThingPhoto thing={groceryThing(item.name) ?? 'box'} box={58} />
											</span>
											<span className="flex min-w-[min(6.5rem,50%)] flex-1 flex-col">
												<span className="line-clamp-2 text-body font-semibold break-words hyphens-auto">
													{item.name}
												</span>
												<span
													aria-live="polite"
													aria-atomic="true"
													className="text-meta break-words text-muted-foreground"
												>
													{/* The new amount slides in. */}
													<span
														key={item.quantity}
														className="inline-block motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
													>
														{isDone ? (
															<span className="flex items-center gap-1.5 font-semibold text-foreground">
																<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-yellow text-on-yellow motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200">
																	<Check
																		role="img"
																		aria-label={t('done')}
																		className="size-3.5 transition-[stroke-dashoffset] delay-75 duration-300 [stroke-dasharray:24] motion-safe:starting:[stroke-dashoffset:24]"
																		strokeWidth={3.5}
																	/>
																</span>
																{t('inStock', { amount: stockText })}
															</span>
														) : (
															<>
																{/* A line breaks between now and then, not inside one of them. */}
																<span className="inline-block">
																	{t('inStock', { amount: stockText })},
																</span>{' '}
																<span className="inline-block">
																	{t('afterwards', {
																		amount: quantityText(
																			clampQuantity(item.quantity + amount),
																			item.unit,
																		),
																	})}
																</span>
															</>
														)}
													</span>
												</span>
											</span>
											<Button
												type="button"
												variant="secondary"
												onClick={() => void quickRestock(item)}
												disabled={busy}
												focusableWhenDisabled
												className={cn(
													'min-h-11 max-w-full shrink-0 gap-1 px-[min(0.75rem,3vw)] text-meta whitespace-normal aria-disabled:pointer-events-none',
													isDone && 'bg-transparent text-muted-foreground',
												)}
												aria-busy={busy}
												aria-label={t('increaseByAria', { name: item.name, amount: amountText })}
											>
												{busy ? (
													<Spinner aria-hidden className="size-3.5" />
												) : (
													<Plus aria-hidden className="size-3.5" strokeWidth={2.6} />
												)}
												{amountText}
											</Button>
										</div>
									</SwipeRow>
								</li>
							);
						})}
					</ul>
				</div>
				<DrawerFooter className="pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
					<DrawerClose render={<Button variant="secondary" size="lg" />}>{t('close')}</DrawerClose>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
}
