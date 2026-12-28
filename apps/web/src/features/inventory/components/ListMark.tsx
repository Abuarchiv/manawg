'use client';

import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon, PlusIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { type InventoryItemDto, normalizeForMatch } from '@/features/inventory/inventory';
import { cn } from '@/shared/lib/cn';
import { hop, photoOf } from './shelf-motion';

/** What the supplies know about the shopping list. */
export interface ShoppingMarks {
	/** Who put an open entry on the list, by normalized name; undefined until the list has loaded. */
	listed: ReadonlyMap<string, string> | undefined;
	/** Normalized names somebody bought in the last hours; the stock may not know it yet. */
	bought: ReadonlySet<string>;
	/** Normalized names on their way to the server. */
	adding: ReadonlySet<string>;
	addToList: (item: InventoryItemDto) => void;
	href: string;
}

/** Green check that draws itself; `face` adds the person who put the thing on the list. */
export function ListedBy({ memberId, face = false }: { memberId: string; face?: boolean }) {
	const t = useTranslations('inventory.shelf');
	const { members, identity } = useWg();
	const member = members.length > 1 ? members.find((other) => other.id === memberId) : undefined;
	return (
		<span className="inline-flex min-w-0 items-center gap-1 text-meta font-semibold max-[350px]:text-xs motion-safe:animate-in motion-safe:fade-in-0">
			{/* Very narrow, the words need the room; the name is read out below. */}
			<span className="flex shrink-0 items-center gap-0.5 max-[350px]:hidden">
				{face && member && <MemberAvatar name={member.name} size={20} />}
				<span className="flex size-[20px] items-center justify-center rounded-full bg-brand text-on-brand motion-safe:animate-in motion-safe:zoom-in-50">
					<CheckIcon
						aria-hidden
						className="size-[14px] transition-[stroke-dashoffset] delay-75 duration-300 [stroke-dasharray:24] motion-safe:starting:[stroke-dashoffset:24]"
						strokeWidth={3}
					/>
				</span>
			</span>
			<span className="min-w-0">{t('listed')}</span>
			{member && (
				<span className="sr-only">
					{t('listedBy', {
						who: member.id === identity.memberId ? 'self' : 'other',
						name: member.name,
					})}
				</span>
			)}
		</span>
	);
}

/** Under a scarce supply that is not on the list yet: one tap puts it there. */
export function ListMark({
	item,
	marks,
	className,
}: {
	item: InventoryItemDto;
	marks: ShoppingMarks;
	className?: string;
}) {
	const t = useTranslations('inventory.shelf');
	const name = normalizeForMatch(item.name);
	const memberId = marks.listed?.get(name);
	const adding = marks.adding.has(name);
	const asked = useRef(false);

	// The button goes away: focus stays on this supply, which says now that it is listed, and its photo confirms.
	useLayoutEffect(() => {
		if (memberId === undefined || !asked.current) return;
		asked.current = false;
		document.getElementById(`inventory-${item.id}`)?.focus({ preventScroll: true });
		hop(photoOf(item.id));
	}, [memberId, item.id]);

	if (!marks.listed || memberId !== undefined) return null;
	if (marks.bought.has(name)) {
		return (
			<span className={cn('flex items-center px-2 text-meta text-muted-foreground', className)}>
				{t('bought')}
			</span>
		);
	}
	return (
		<Button
			type="button"
			variant="ghost"
			size="sm"
			className={cn('px-2 text-left aria-disabled:pointer-events-none', className)}
			disabled={adding}
			focusableWhenDisabled
			aria-busy={adding}
			onClick={() => {
				asked.current = true;
				marks.addToList(item);
			}}
			aria-label={t('addAria', { name: item.name })}
		>
			{adding ? (
				// Only a slow answer shows that it is still on its way.
				<Spinner
					data-icon="inline-start"
					aria-hidden
					className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:delay-200 motion-safe:fill-mode-both"
				/>
			) : (
				<PlusIcon data-icon="inline-start" aria-hidden />
			)}
			{t('add')}
		</Button>
	);
}
