import { useLocale, useTranslations } from 'next-intl';
import { memo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { NAME_MAX } from '@/features/shopping/components/constants';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { groceryThing } from '@/shared/things';

/** Id of the message that explains a failed add. */
export const ADD_ERROR_ID = 'shopping-add-error';

/**
 * Memoized: a parent render (list poll, pantry fetch) must not re-render the controlled field
 * while the browser holds typed text React has not seen yet, or the text is reset.
 */
export const ShoppingAddBar = memo(function ShoppingAddBar({
	value,
	onChange,
	onSubmit,
	onPasteList,
	adding,
	inUse,
	invalid,
}: {
	value: string;
	/** `asOne`: the commas in the text do not separate items. */
	onChange: (value: string, asOne?: boolean) => void;
	onSubmit: () => void;
	/** True when the pasted text was taken as a list; the field then stays as it is. */
	onPasteList: (text: string) => boolean;
	adding: boolean;
	/** The field has the focus: an example shows how to add an amount. */
	inUse: boolean;
	invalid: boolean;
}) {
	const locale = useLocale() as Locale;
	const t = useTranslations('shopping.addBar');
	const inputRef = useRef<HTMLInputElement>(null);
	const thing = groceryThing(parseShoppingInput(value, locale).name, locale);
	return (
		<form
			id="shopping-add-form"
			onSubmit={(event) => {
				event.preventDefault();
				// The button stays the way into the field while nothing is typed.
				if (value.trim()) onSubmit();
				else inputRef.current?.focus();
			}}
			className="relative"
		>
			<Input
				ref={inputRef}
				id="shopping-name"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				// The paste event, not onChange: a one-line field drops the line breaks.
				onPaste={(event) => {
					if (onPasteList(event.clipboardData.getData('text/plain'))) event.preventDefault();
				}}
				maxLength={NAME_MAX}
				placeholder={t(inUse ? 'example' : 'placeholder')}
				aria-label={t('nameAria')}
				enterKeyHint="done"
				aria-invalid={invalid}
				aria-describedby={invalid ? ADD_ERROR_ID : undefined}
				className={cn(
					'h-[48px] rounded-full text-ellipsis pr-[60px] text-foreground in-[.bg-brand]:bg-background motion-safe:transition-[padding] motion-safe:duration-150',
					thing ? 'pl-[62px]' : 'pl-[20px]',
				)}
			/>
			{/* The photo appears as soon as the word is known. */}
			{thing && (
				<span
					key={thing}
					aria-hidden
					className="pointer-events-none absolute inset-y-0 left-2.5 flex w-[46px] items-center justify-center motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200"
				>
					<ThingPhoto thing={thing} box={42} />
				</span>
			)}
			<Button
				type="submit"
				size="icon"
				// Never disabled while saving: a disabled submit button also blocks Enter in the field,
				// and the next item would be swallowed instead of queued.
				aria-busy={adding}
				aria-label={t('addAria')}
				// mousedown instead of pointerdown: on touch, WebKit fires no click after a pointerdown preventDefault.
				onMouseDown={(event) => event.preventDefault()}
				className="absolute top-1/2 right-1.5 size-[44px] -translate-y-1/2"
			>
				{adding ? <Spinner aria-hidden /> : <PlusIcon aria-hidden className="size-[24px]" />}
			</Button>
		</form>
	);
});
