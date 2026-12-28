import type { ReactNode } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

const layout = LinearTransition.duration(220);
const entering = FadeIn.duration(160);
const exiting = FadeOut.duration(120);

/**
 * A list entry that fades in and out and slides when its neighbours change. Around lists put
 * `LayoutAnimationConfig skipEntering`, so nothing fades in when the screen opens. Follows the
 * reduced motion setting of the phone.
 */
export function Moving({
	children,
	style,
	onLayout,
}: {
	children: ReactNode;
	style?: StyleProp<ViewStyle>;
	onLayout?: ViewProps['onLayout'];
}) {
	return (
		<Animated.View
			layout={layout}
			entering={entering}
			exiting={exiting}
			onLayout={onLayout}
			style={style}
		>
			{children}
		</Animated.View>
	);
}
