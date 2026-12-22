import { createContext, type ReactNode, use, useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography } from '~/components/ui';
import { FONT, RADIUS, useColors } from '~/lib/theme';

type Notice = { text: string; action?: { label: string; onPress: () => void } };

const SHOW_MS = 6_000;
const TAB_BAR_HEIGHT = 72;

const SnackbarContext = createContext<(notice: Notice | null) => void>(() => {});

/** Shows one short notice above the tab bar; a new one replaces the old one, null removes it. */
export function useSnackbar() {
	return use(SnackbarContext);
}

export function SnackbarProvider({ children }: { children: ReactNode }) {
	const [notice, setNotice] = useState<Notice | null>(null);
	const colors = useColors();
	const insets = useSafeAreaInsets();

	const show = useCallback((next: Notice | null) => {
		setNotice(next);
		if (next) AccessibilityInfo.announceForAccessibility(next.text);
	}, []);

	useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => setNotice(null), SHOW_MS);
		return () => clearTimeout(timer);
	}, [notice]);

	const action = notice?.action;
	return (
		<SnackbarContext value={show}>
			{children}
			{notice ? (
				<Animated.View
					key={notice.text}
					entering={FadeInDown.duration(180)}
					exiting={FadeOutDown.duration(140)}
					style={{
						position: 'absolute',
						left: 16,
						right: 16,
						bottom: insets.bottom + TAB_BAR_HEIGHT,
						flexDirection: 'row',
						alignItems: 'center',
						gap: 12,
						paddingHorizontal: 18,
						paddingVertical: 14,
						borderRadius: RADIUS.card,
						backgroundColor: colors.foreground,
					}}
				>
					<Typography variant="meta" color="background" style={{ flex: 1 }}>
						{notice.text}
					</Typography>
					{action ? (
						<Pressable
							accessibilityRole="button"
							hitSlop={14}
							onPress={() => {
								setNotice(null);
								action.onPress();
							}}
						>
							<Typography
								variant="meta"
								color="background"
								style={{ fontFamily: FONT.bold, textDecorationLine: 'underline' }}
							>
								{action.label}
							</Typography>
						</Pressable>
					) : null}
				</Animated.View>
			) : null}
		</SnackbarContext>
	);
}
