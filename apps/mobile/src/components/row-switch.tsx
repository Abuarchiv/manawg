import { Switch, View } from 'react-native';
import { useColors } from '~/lib/theme';

/** The switch at the end of a `Row` with `checked`: the whole row is pressed, this one only shows it. */
export function RowSwitch({ value, disabled = false }: { value: boolean; disabled?: boolean }) {
	const colors = useColors();
	return (
		<View
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
		>
			<Switch
				value={value}
				disabled={disabled}
				trackColor={{ false: colors.input, true: colors.brand }}
				ios_backgroundColor={colors.input}
				thumbColor="#ffffff"
			/>
		</View>
	);
}
