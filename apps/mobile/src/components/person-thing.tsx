import { View } from 'react-native';
import type { Thing as ThingName } from '@/shared/things';
import { Glyph } from '~/components/glyph';
import { Thing } from '~/components/thing';
import { MemberAvatar } from '~/components/ui';
import { FACE, useColors } from '~/lib/theme';

/**
 * Leading picture of a row about something a person did: the thing itself, and that person as a
 * small face on its corner. Two of several things share the place; a done one has a check instead.
 */
export function PersonThing({
	things,
	name,
	size = FACE.row,
	done = false,
}: {
	things: readonly ThingName[];
	/** Without one there is no face. */
	name?: string | undefined;
	size?: number;
	done?: boolean;
}) {
	const colors = useColors();
	const pair = things.length > 1;
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={{
				width: size,
				height: size,
				flexShrink: 0,
				flexDirection: 'row',
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			{things.slice(0, 2).map((thing, index) => (
				<View
					key={thing}
					style={pair ? (index ? { marginTop: 10, marginLeft: -12 } : { marginTop: -10 }) : null}
				>
					<Thing thing={thing} box={size * (pair ? 0.7 : 1)} />
				</View>
			))}
			{done ? (
				<View
					style={{
						position: 'absolute',
						right: -4,
						bottom: -4,
						width: FACE.picture,
						height: FACE.picture,
						borderRadius: FACE.picture / 2,
						alignItems: 'center',
						justifyContent: 'center',
						backgroundColor: colors.brand,
						boxShadow: `0 0 0 2px ${colors.background}`,
					}}
				>
					<Glyph name="check" size={10} color={colors.onBrand} strokeWidth={4} />
				</View>
			) : name ? (
				<View style={{ position: 'absolute', right: -4, bottom: -4 }}>
					<MemberAvatar name={name} size={FACE.picture} ring={colors.background} />
				</View>
			) : null}
		</View>
	);
}
