import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tappable, Typography } from '~/components/ui';
import { FONT, GUTTER, TOUCH } from '~/lib/theme';

const IOS = Platform.OS === 'ios';

/** An iOS sheet starts this far below the top of the screen; an Android one fills it. */
const SHEET_TOP = IOS ? (initialWindowMetrics?.insets.top ?? 0) + 10 : 0;

/**
 * A full-height sheet: a header with the way out, and the content below it. The header is part of
 * the content, because the system's own lies on top of it on recent iOS versions.
 */
export function Sheet({
	title,
	close,
	children,
}: {
	title: string;
	/** Label of the button that closes the sheet. */
	close: string;
	children: ReactNode;
}) {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	return (
		<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={SHEET_TOP}>
			<View
				style={{
					flexDirection: 'row',
					alignItems: 'center',
					gap: 12,
					paddingTop: IOS ? 10 : insets.top + 6,
					paddingBottom: 6,
					paddingHorizontal: GUTTER,
				}}
			>
				<View style={{ flex: 1, alignItems: 'flex-start' }}>
					<Tappable
						accessibilityRole="button"
						onPress={() => router.back()}
						hitSlop={8}
						style={{ minHeight: TOUCH, justifyContent: 'center' }}
					>
						<Typography maxFontSizeMultiplier={1.3}>{close}</Typography>
					</Tappable>
				</View>
				<Typography
					accessibilityRole="header"
					maxFontSizeMultiplier={1.3}
					style={{ fontFamily: FONT.bold }}
				>
					{title}
				</Typography>
				<View style={{ flex: 1 }} />
			</View>
			{children}
		</KeyboardAvoidingView>
	);
}
