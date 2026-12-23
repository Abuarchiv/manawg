import { useLocale } from 'next-intl';
import { formatEuroCents } from '@/core/utils/money';
import { cn } from '@/shared/lib/cn';

const NUMBER = /[\d.,\s+\u2212-]/;

/**
 * The amount a screen is about: as big as the width allows, with a smaller currency sign. Digits
 * that change roll in, so a new amount is seen as a change and not as a different screen.
 */
export function RollingAmount({
	cents,
	currency,
	rem = 3.75,
	className,
}: {
	cents: number;
	currency: string | undefined;
	/** Largest size; long amounts and large text shrink to the width instead. */
	rem?: number;
	className?: string;
}) {
	const locale = useLocale();
	const text = formatEuroCents(cents, currency, { locale });
	// Keys count from the right: a new leading digit does not move the others.
	const chars = Array.from(text, (char, index) => ({ char, key: `${text.length - index}${char}` }));
	return (
		<span className={cn('@container block w-full min-w-0', className)}>
			<span className="sr-only">{text}</span>
			<span
				aria-hidden
				className="flex w-full items-baseline [justify-content:inherit] leading-[1.12] font-extrabold tracking-[-0.045em] whitespace-pre"
				style={{ fontSize: `min(${rem}rem, ${(100 / (chars.length * 0.56)).toFixed(2)}cqi)` }}
			>
				{chars.map(({ char, key }) => (
					<span
						key={key}
						className={cn(
							'inline-block animate-in duration-300 ease-out fade-in-0 slide-in-from-bottom-3',
							!NUMBER.test(char) && 'text-[0.78em] font-bold',
							// The space before the currency sign is narrower than a full one at this size.
							/\s/.test(char) && 'w-[0.16em]',
						)}
					>
						{char}
					</span>
				))}
			</span>
		</span>
	);
}
