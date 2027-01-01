import { StyleSheet, View } from 'react-native';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { Tappable, Typography } from '~/components/ui';
import { tapFeedback } from '~/lib/haptics';
import { locale } from '~/lib/i18n';
import { TOUCH, useColors } from '~/lib/theme';

const COLUMNS = 6;
const two = (value: number) => String(value).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, hour) => two(hour));
const MINUTES = Array.from({ length: 12 }, (_, index) => two(index * 5));

const time = dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

/** A time as `HH:mm` in words. */
export const clock = (value: string) => time.format(new Date(`2000-01-01T${value}:00Z`));

/** A time of the day in two taps: the hour, then the minutes in steps of five. */
export function TimePicker({
	value,
	from,
	onChange,
}: {
	/** `HH:mm`, or empty while there is none. */
	value: string;
	/** What the first tap starts from while there is none. */
	from: string;
	onChange: (time: string) => void;
}) {
	const [hour = '', minute = ''] = (value || from).split(':');
	return (
		<View style={{ gap: 12, paddingBottom: 12 }}>
			<Cells
				options={HOURS}
				chosen={value ? hour : null}
				timeOf={(option) => `${option}:${value ? minute : '00'}`}
				onChange={onChange}
			/>
			<Cells
				options={MINUTES}
				chosen={value ? minute : null}
				timeOf={(option) => `${hour}:${option}`}
				prefix=":"
				onChange={onChange}
			/>
		</View>
	);
}

function Cells({
	options,
	chosen,
	timeOf,
	prefix = '',
	onChange,
}: {
	options: string[];
	chosen: string | null;
	/** The time a tap on the option gives; also its name for screen readers. */
	timeOf: (option: string) => string;
	prefix?: string;
	onChange: (time: string) => void;
}) {
	const colors = useColors();
	return (
		<View accessibilityRole="radiogroup" style={styles.grid}>
			{options.map((option) => {
				const checked = option === chosen;
				return (
					<Tappable
						key={option}
						accessibilityRole="radio"
						accessibilityLabel={clock(timeOf(option))}
						accessibilityState={{ checked }}
						onPress={() => {
							tapFeedback();
							onChange(timeOf(option));
						}}
						style={styles.cell}
					>
						<View
							// Android draws a square once a flattened view gets a colour later.
							collapsable={false}
							style={[styles.pill, checked && { backgroundColor: colors.brand }]}
						>
							<Typography
								variant={checked ? 'strong' : 'body'}
								maxFontSizeMultiplier={1.2}
								color={checked ? 'onBrand' : 'foreground'}
							>
								{`${prefix}${option}`}
							</Typography>
						</View>
					</Tappable>
				);
			})}
		</View>
	);
}

const styles = StyleSheet.create({
	grid: { flexDirection: 'row', flexWrap: 'wrap' },
	cell: {
		width: `${100 / COLUMNS}%`,
		height: TOUCH,
		alignItems: 'center',
		justifyContent: 'center',
	},
	pill: {
		width: 48,
		maxWidth: '100%',
		height: 36,
		borderRadius: 18,
		alignItems: 'center',
		justifyContent: 'center',
	},
});
