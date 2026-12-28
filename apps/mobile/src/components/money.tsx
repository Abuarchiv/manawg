import { Text } from 'react-native';
import { formatMoney } from '@/core/utils/money';
import { Typography } from '~/components/ui';
import { locale } from '~/lib/i18n';

const SIZES = { display: 44, title: 28 };

/** A large amount with a smaller currency sign, so the digits are what one reads. */
export function Money({
	cents,
	currency,
	variant,
}: {
	cents: number;
	currency: string;
	variant: keyof typeof SIZES;
}) {
	const text = formatMoney(cents, currency, { locale });
	return (
		<Typography
			variant={variant}
			accessibilityLabel={text}
			numberOfLines={1}
			adjustsFontSizeToFit
			maxFontSizeMultiplier={1.3}
		>
			{Array.from(text.matchAll(/^\D+|\D+$|[.,]|[^.,]*\d/g), ({ 0: part, index }) =>
				/\d/.test(part) ? (
					part
				) : (
					// A run of its own: kerning pulls the comma of "7,70" right under the sevens.
					<Text
						key={index}
						style={{
							fontSize: /^[.,]$/.test(part) ? undefined : SIZES[variant] * 0.78,
							letterSpacing: 0,
						}}
					>
						{part}
					</Text>
				),
			)}
		</Typography>
	);
}
