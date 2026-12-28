import { useState } from 'react';
import { View } from 'react-native';
import { currencySign } from '@/core/utils/money';
import { SUPPORTED_CURRENCIES } from '@/core/validators/currencies';
import { Glyph } from '~/components/glyph';
import { Fold } from '~/components/section-head';
import { Row, Typography } from '~/components/ui';
import { tapFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { useColors } from '~/lib/theme';

/** Code and sign; Hermes has no `Intl.DisplayNames`, so there are no names to show. */
function label(code: string): string {
	const { sign } = currencySign(code, locale);
	return sign === code ? code : `${code} (${sign})`;
}

/** The currency of a flat as a form row; a tap opens the list of all of them. */
export function CurrencyField({
	value,
	onChange,
}: {
	value: string;
	onChange: (currency: string) => void;
}) {
	const t = useT();
	const [picks, setPicks] = useState(0);
	return (
		// Remounted on a choice, which closes the list again.
		<Fold key={picks} field title={t('entry.start.currency')} aside={label(value)}>
			<CurrencyList
				value={value}
				onChange={(code) => {
					setPicks(picks + 1);
					onChange(code);
				}}
			/>
		</Fold>
	);
}

/** Only mounted while open, so the closed row formats one currency and not all of them. */
function CurrencyList({ value, onChange }: { value: string; onChange: (code: string) => void }) {
	const colors = useColors();
	return (
		<View>
			{SUPPORTED_CURRENCIES.map((code) => (
				<Row
					key={code}
					selected={code === value}
					onPress={() => {
						tapFeedback();
						onChange(code);
					}}
				>
					<Typography variant={code === value ? 'strong' : 'body'} style={{ flex: 1 }}>
						{label(code)}
					</Typography>
					{code === value ? <Glyph name="check" size={20} color={colors.foreground} /> : null}
				</Row>
			))}
		</View>
	);
}
