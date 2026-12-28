import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { CloseIcon } from '@/components/ui/icons';
import { cn } from '@/shared/lib/cn';
import { GroceryPhoto } from './GroceryPhoto';
import { PhotoStack } from './PhotoStack';
import styles from './shopping.module.css';
import type { ShoppingItem } from './shopping-types';
import type { FreshPurchases } from './use-fresh-purchases';

/** An item bought within this time was ticked off just now, not before the page was opened. */
const JUST_NOW_MS = 2000;
const TRAY_PHOTOS = 3;

function LandedPhoto({ item }: { item: ShoppingItem }) {
	const [landing, setLanding] = useState(
		() => Date.now() - Date.parse(item.boughtAt ?? '') < JUST_NOW_MS,
	);
	return (
		<span
			// Landed for good: a photo that changes its place would otherwise land once more.
			onAnimationEnd={() => setLanding(false)}
			className={cn(
				'flex w-[40px] not-first:-ml-[26px] shrink-0 items-center justify-center max-[350px]:w-[34px] nth-[n+2]:max-[350px]:hidden',
				landing && styles.landed,
			)}
		>
			<GroceryPhoto name={item.name} box={40} />
		</span>
	);
}

function DismissButton({ onClick, className }: { onClick: () => void; className?: string }) {
	const t = useTranslations('shopping.receipt');
	return (
		<Button
			variant="ghost"
			size="icon"
			aria-label={t('dismiss')}
			onClick={onClick}
			className={cn('shrink-0', className)}
		>
			<CloseIcon aria-hidden />
		</Button>
	);
}

/** On top of the input while shopping: what is already in the cart, and the expense for it. */
export function CartTray({
	purchases,
	onShow,
}: {
	purchases: FreshPurchases;
	/** Shows what is in the cart, where a wrong tick can be taken back. */
	onShow: () => void;
}) {
	const t = useTranslations('shopping.receipt');
	const { items, href, onOpen, dismiss } = purchases;
	return (
		<div className={cn('@container', styles.cart)}>
			{/* The bar is fixed, so with large text it keeps to one row: first the words go, then the photos. */}
			<div className="flex items-center justify-end pb-1.5 pl-1">
				<span className="sr-only @min-[13rem]:hidden">{t('inCart', { count: items.length })}</span>
				<button
					type="button"
					tabIndex={0}
					aria-label={t('inCart', { count: items.length })}
					onClick={onShow}
					className="mr-auto flex min-h-11 min-w-0 items-center gap-1.5 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-on-brand motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97] @max-[13rem]:hidden"
				>
					<span aria-hidden className="flex shrink-0 items-center">
						{items.slice(0, TRAY_PHOTOS).map((item) => (
							<LandedPhoto key={item.id} item={item} />
						))}
					</span>
					<span
						key={items.length}
						className="text-sm leading-tight font-bold whitespace-nowrap max-[350px]:text-xs motion-safe:animate-in motion-safe:zoom-in-90"
					>
						<span className="@max-[20rem]:hidden">{t('inCart', { count: items.length })}</span>
						<span className="@min-[20rem]:hidden">{items.length}</span>
					</span>
				</button>
				<Link
					href={href}
					onClick={onOpen}
					className={cn(
						buttonVariants(),
						'ml-2 min-w-0 bg-white px-2.5 text-sm text-[#0a6938] hover:bg-white/85 active:bg-white/85 @min-[13rem]:whitespace-nowrap max-[350px]:text-xs @max-[13rem]:flex-1 @max-[13rem]:py-1 @max-[13rem]:text-xs',
					)}
				>
					{t('cta')}
				</Link>
				<DismissButton
					onClick={dismiss}
					className="-mr-1 hover:bg-on-brand/10 hover:text-on-brand active:bg-on-brand/10"
				/>
			</div>
		</div>
	);
}

/** The same after the shopping trip, as a quiet row of the page. */
export function EarlierPurchases({ purchases }: { purchases: FreshPurchases }) {
	const t = useTranslations('shopping.receipt');
	const { items, href, onOpen, dismiss } = purchases;
	return (
		<div className="flex items-center gap-2">
			<Link
				href={href}
				onClick={onOpen}
				className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl text-base outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
			>
				<span className="flex w-[52px] shrink-0 items-center justify-center">
					<PhotoStack items={items} count={2} />
				</span>
				<span className="flex min-w-0 flex-1 flex-col gap-0.5 py-2">
					<span className="font-semibold">{t('cta')}</span>
					<span className="truncate text-sm text-muted-foreground">
						{items.map((item) => item.name).join(', ')}
					</span>
				</span>
			</Link>
			<DismissButton onClick={dismiss} className="-mr-2 text-muted-foreground" />
		</div>
	);
}
