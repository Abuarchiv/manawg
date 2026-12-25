import { useLocale, useTranslations } from 'next-intl';
import { MinusIcon, PlusIcon } from '@/components/ui/icons';
import { formatDecimal } from '@/core/utils/amount';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { useRoll } from './shelf-motion';

const STEP =
	'flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring aria-disabled:opacity-30 not-aria-disabled:active:bg-accent motion-safe:transition-transform motion-safe:duration-100 not-aria-disabled:motion-safe:active:scale-90 [&>svg]:size-5';

/** Take one, put one back: the most frequent action, one tap from the list. */
export function QuantityStepper({
	name,
	quantity,
	unit,
	onStep,
	withUnit = false,
	className,
}: {
	name: string;
	quantity: number;
	unit: string;
	onStep: (delta: number) => void;
	/** Shows the unit below the number; without it only screen readers hear it. */
	withUnit?: boolean;
	className?: string;
}) {
	const t = useTranslations('inventory');
	const locale = useLocale() as Locale;
	const amountRef = useRoll<HTMLSpanElement>(quantity);
	const empty = quantity === 0;
	const step = (delta: number) => {
		haptic('light');
		onStep(delta);
	};
	return (
		<div
			className={cn(
				'flex min-h-11 shrink-0 items-center justify-between rounded-full bg-secondary',
				className,
			)}
		>
			<button
				type="button"
				tabIndex={0}
				// Stays focusable at 0, so keyboard users do not lose their place.
				aria-disabled={empty}
				onClick={() => !empty && step(-1)}
				aria-label={t(empty ? 'stepper.decreaseZeroAria' : 'stepper.decreaseAria', { name })}
				className={STEP}
			>
				<MinusIcon aria-hidden />
			</button>
			{/* Reaches into the free space around the icons, not over them. */}
			<p
				aria-live="polite"
				aria-atomic="true"
				// A short unit stays beside its number ("0,5 L"), a long word moves below it.
				className="-mx-1.5 flex min-w-7 flex-wrap items-baseline justify-center gap-x-1 text-center"
			>
				<span ref={amountRef} className="text-lg leading-5 font-bold">
					{formatDecimal(quantity, locale)}
				</span>{' '}
				<span className={withUnit ? 'text-xs leading-4 text-muted-foreground' : 'sr-only'}>
					{t('unit', { unit, count: quantity })}
				</span>
			</p>
			<button
				type="button"
				tabIndex={0}
				onClick={() => step(1)}
				aria-label={t('stepper.increaseAria', { name })}
				className={STEP}
			>
				<PlusIcon aria-hidden />
			</button>
		</div>
	);
}
