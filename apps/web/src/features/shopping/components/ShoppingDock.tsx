import dynamic from 'next/dynamic';
import { useLocale } from 'next-intl';
import { type ComponentProps, useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { useStableCallback } from '@/core/hooks/use-stable-callback';
import type { AddOutcome } from '@/features/shopping/hooks/use-shopping-add';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import { matchNames } from '@/features/shopping/shopping-history';
import { pasteAsText, planShoppingPaste } from '@/features/shopping/shopping-paste';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { HANDED_PARAM, takeHanded } from '@/shared/lib/handed-prefill';
import { useNewParam } from '@/shared/lib/use-new-param';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';
import { groceryThing, type Thing, thingUrl } from '@/shared/things';
import { CartTray } from './CartTray';
import { CART_ATTRIBUTE } from './fly-photo';
import { ITEM_BOX } from './item-grid';
import { ADD_ERROR_ID, ShoppingAddBar } from './ShoppingAddBar';
import type { PastedList } from './ShoppingPasteSheet';
import { SuggestionPills } from './SuggestionPills';
import type { ShoppingItem } from './shopping-types';
import type { FreshPurchases } from './use-fresh-purchases';

/** The photos of all suggestions are loaded once the page is quiet, so they are there offline. */
const PRELOAD_MS = 2000;
const ON_LIST = 'shopping.errors.duplicate';

const loadPasteSheet = () =>
	import('./ShoppingPasteSheet').then((module) => module.ShoppingPasteSheet);
// Closed on arrival, so it loads after the list is on screen.
const ShoppingPasteSheet = dynamic(whenOnline(loadPasteSheet), { ssr: false });

/**
 * Thumb reach of the page: the input, and on top of it the green cart with what was just bought.
 * While the input is in use, the cart makes room for the list and suggestions wait right above it.
 * Errors show here too, because the top of the list may be far away.
 */
export function ShoppingDock({
	cart,
	onShowCart,
	items,
	suggestions,
	onSuggestion,
	addError,
	actionError,
	notice,
	listSettled,
	onPrefill,
	...addBar
}: Omit<ComponentProps<typeof ShoppingAddBar>, 'invalid' | 'inUse' | 'onPasteList'> & {
	/** Null until something was ticked off. */
	cart: FreshPurchases | null;
	/** Shows what was ticked off, further down the page. */
	onShowCart: () => void;
	/** The loaded list with its history, searched while typing. */
	items: readonly ShoppingItem[];
	suggestions: readonly string[];
	onSuggestion: (name: string, quantity: string | null) => Promise<AddOutcome>;
	/** The first read of the list is through: only then is it known what is already on it. */
	listSettled: boolean;
	/** Replaces the field with text handed over from elsewhere. */
	onPrefill: (text: string) => void;
	addError: Message | null;
	actionError: Message | null;
	notice: Message | null;
}) {
	const locale = useLocale() as Locale;
	const render = useMessage();
	const [inUse, setInUse] = useState(false);
	const tray = inUse ? null : cart;
	const [paste, setPaste] = useState<PastedList | null>(null);
	usePreload(loadPasteSheet);
	const openList = (text: string): boolean => {
		const plan = planShoppingPaste(text, locale, items);
		if (plan) setPaste({ text, plan });
		return plan !== null;
	};
	// Into typed text a paste goes as usual.
	const pasteList = useStableCallback(
		(text: string): boolean => !addBar.value.trim() && openList(text),
	);
	// Text already typed stays; the new text goes behind it.
	const intoField = (text: string): void =>
		addBar.onChange(
			pasteAsText([addBar.value, text].filter((part) => part.trim()).join('\n')),
			true,
		);
	// A text from elsewhere waits: a list is asked about, anything else replaces the field, so it
	// does not run together with a leftover draft into one name.
	useNewParam(
		() => {
			const handed = takeHanded('shopping');
			if (handed && !(handed.list && openList(handed.text))) onPrefill(pasteAsText(handed.text));
		},
		HANDED_PARAM,
		listSettled,
	);
	// An amount typed in front ("2 Milch") is not part of the name and beats the remembered one.
	const typed = parseShoppingInput(addBar.value, locale);
	const matching = !inUse
		? []
		: typed.name
			? matchNames(items, suggestions, typed.name).map((match) => ({
					...match,
					quantity: typed.quantity ?? match.quantity,
				}))
			: suggestions.map((name) => ({ name, quantity: null }));
	const photos = suggestions
		.map((name) => groceryThing(name, locale))
		.filter((thing) => thing !== undefined)
		.join();
	useEffect(() => {
		if (!photos) return;
		const timer = window.setTimeout(() => {
			for (const thing of photos.split(',')) new Image().src = thingUrl(thing as Thing, ITEM_BOX);
		}, PRELOAD_MS);
		return () => window.clearTimeout(timer);
	}, [photos]);
	return (
		<>
			{/* The list ends here, not behind the tab bar: that one lies above this ground. */}
			<div
				aria-hidden
				className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto h-[calc(var(--app-nav-height,5rem)+var(--thumb-action-space,4rem)+1.25rem)] w-full max-w-[var(--app-nav-width)] bg-linear-to-t from-background from-[calc(100%-1.75rem)] to-transparent"
			/>
			<ThumbAction bar>
				{/* biome-ignore lint/a11y/noStaticElementInteractions: only watches whether the input is in use. */}
				<div
					className="flex flex-col gap-2"
					onFocus={(event) => {
						if (event.target instanceof HTMLInputElement) setInUse(true);
					}}
					onBlur={(event) => {
						if (!event.currentTarget.contains(event.relatedTarget)) setInUse(false);
					}}
				>
					{[actionError, addError].map(
						(error) =>
							error && (
								<div key={error.key} className="rounded-xl bg-background shadow-float">
									<Alert
										// Already on the list is good news, unless an amount is left to enter.
										variant={error.key === ON_LIST ? 'default' : 'destructive'}
										id={error === addError ? ADD_ERROR_ID : undefined}
									>
										<AlertDescription>{render(error)}</AlertDescription>
									</Alert>
								</div>
							),
					)}
					{notice && (
						<Alert className="shadow-float">
							<AlertDescription>{render(notice)}</AlertDescription>
						</Alert>
					)}
					{inUse && matching.length > 0 && (
						<SuggestionPills
							entries={matching}
							onAdd={(name, quantity) => {
								addBar.onChange('');
								void onSuggestion(name, quantity);
							}}
						/>
					)}
					<div
						{...{ [CART_ATTRIBUTE]: '' }}
						className={cn('rounded-4xl', tray && 'bg-brand p-1.5 text-on-brand shadow-float')}
					>
						{tray && <CartTray purchases={tray} onShow={onShowCart} />}
						<ShoppingAddBar
							{...addBar}
							onPasteList={pasteList}
							inUse={inUse}
							invalid={addError !== null && addError.key !== ON_LIST}
						/>
					</div>
				</div>
			</ThumbAction>
			<ShoppingPasteSheet
				paste={paste}
				error={addError}
				onAdd={onSuggestion}
				onAsText={(text) => {
					intoField(text);
					setPaste(null);
				}}
				onClose={() => setPaste(null)}
			/>
		</>
	);
}
