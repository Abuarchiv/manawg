import { Text } from 'react-native';
import { formatEuroCents } from '@/core/utils/money';
import { Typography } from '~/components/ui';
import { locale } from '~/lib/i18n';
import { FONT, useColors } from '~/lib/theme';

const SIZES = { display: 52, figure: 28 };

/** A large amount: the currency sign is smaller and quieter, so the digits are what one reads. */
export function Money({
	cents,
	currency = 'EUR',
	variant,
}: {
	cents: number;
	currency?: string | undefined;
	variant: keyof typeof SIZES;
}) {
	const colors = useColors();
	const text = formatEuroCents(cents, currency, { locale });
	return (
		<Typography
			variant={variant}
			accessibilityLabel={text}
			numberOfLines={1}
			adjustsFontSizeToFit
			maxFontSizeMultiplier={1.3}
		>
			{text.split(/([\d.,\s\u2019-]*\d)/).map((part) =>
				/\d/.test(part) ? (
					part
				) : (
					<Text
						key={part}
						style={{
							fontFamily: FONT.semibold,
							fontSize: SIZES[variant] * 0.62,
							color: colors.mutedForeground,
						}}
					>
						{part}
					</Text>
				),
			)}
		</Typography>
	);
}
