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
	/** Normalized names on their way to the server. */
	adding: ReadonlySet<string>;
	addToList: (item: InventoryItemDto) => void;
	href: string;
}

/** Yellow check that draws itself, with the face of the person who put the thing on the list. */
export function ListedBy({
	memberId,
	label,
	className,
}: {
	memberId: string;
	label?: string;
	className?: string;
}) {
	const t = useTranslations('inventory.shelf');
	const { members, identity } = useWg();
	const member = members.length > 1 ? members.find((other) => other.id === memberId) : undefined;
	return (
		<span
			className={cn(
				'inline-flex min-w-0 items-center gap-1 text-meta font-semibold motion-safe:animate-in motion-safe:fade-in-0',
				className,
			)}
		>
			{/* Pixels like the avatar, so the check does not grow over the face with large text. */}
			<span className="flex shrink-0 items-center">
				{member && <MemberAvatar name={member.name} size={24} />}
				<span
					className={`flex size-[20px] items-center justify-center rounded-full bg-yellow text-on-yellow motion-safe:animate-in motion-safe:zoom-in-50 ${member ? '-ml-[4px] ring-2 ring-background' : ''}`}
				>
					<CheckIcon
						aria-hidden
						className="size-[14px] transition-[stroke-dashoffset] delay-75 duration-300 [stroke-dasharray:24] motion-safe:starting:[stroke-dashoffset:24]"
						strokeWidth={3}
					/>
				</span>
			</span>
			<span className={label ? 'min-w-0' : 'sr-only'}>{label ?? t('listed')}</span>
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

/** The place under a scarce supply: one tap puts it on the list, then it says that it is there. */
export function ListMark({ item, marks }: { item: InventoryItemDto; marks: ShoppingMarks }) {
	const t = useTranslations('inventory.shelf');
	const name = normalizeForMatch(item.name);
	const memberId = marks.listed?.get(name);
	const adding = marks.adding.has(name);
	const asked = useRef(false);

	// The button gives way to the mark: focus stays on this supply, and its photo confirms.
	useLayoutEffect(() => {
		if (memberId === undefined || !asked.current) return;
		asked.current = false;
		document.getElementById(`inventory-${item.id}`)?.focus({ preventScroll: true });
		hop(photoOf(item.id));
	}, [memberId, item.id]);

	return (
		<div aria-live="polite" className="flex min-h-11 items-center">
			{!marks.listed ? null : memberId !== undefined ? (
				<ListedBy memberId={memberId} label={t('listed')} />
			) : (
				<Button
					type="button"
					variant="ghost"
					size="sm"
					className="-ml-2 px-2 whitespace-nowrap aria-disabled:pointer-events-none"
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
			)}
		</div>
	);
}
