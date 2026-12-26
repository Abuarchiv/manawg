import { Text, View } from 'react-native';
import { groceryThing } from '@/shared/things';
import { Thing } from '~/components/thing';
import { locale } from '~/lib/i18n';
import { FONT, useColors } from '~/lib/theme';

/** Cut-out photo of a grocery; its first letter when there is none for the name. */
export function GroceryPhoto({ name, box }: { name: string; box: number }) {
	const colors = useColors();
	const thing = groceryThing(name, locale);
	if (thing) return <Thing thing={thing} box={box} />;
	const size = Math.round(box * 0.8);
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
		>
			<Text
				allowFontScaling={false}
				style={{
					color: colors.foreground,
					fontFamily: FONT.semibold,
					fontSize: size * 0.72,
					lineHeight: size,
				}}
			>
				{[...name.trim()][0]?.toLocaleUpperCase()}
			</Text>
		</View>
	);
}
