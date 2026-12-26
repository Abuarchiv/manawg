import {
	createContext,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react';
import { AccessibilityInfo, Keyboard, Platform, Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography, underlined } from '~/components/ui';
import { FONT, GUTTER, RADIUS, useColors } from '~/lib/theme';

type Notice = { text: string; action?: { label: string; onPress: () => void } };

const SHOW_MS = 6_000;
const TAB_BAR_HEIGHT = 72;

const SnackbarContext = createContext<(notice: Notice | null) => void>(() => {});
const LiftContext = createContext<(height: number) => void>(() => {});

/** Keeps notices above something fixed at the bottom of the page, such as a field. */
export function useSnackbarLift(height: number) {
	const lift = use(LiftContext);
	useEffect(() => {
		lift(height);
		return () => lift(0);
	}, [lift, height]);
}

/** Shows one short notice above the tab bar; a new one replaces the old one, null removes it. */
export function useSnackbar() {
	return use(SnackbarContext);
}

export function SnackbarProvider({ children }: { children: ReactNode }) {
	const [notice, setNotice] = useState<(Notice & { id: number }) | null>(null);
	const [keyboard, setKeyboard] = useState(0);
	const [lift, setLift] = useState(0);
	const count = useRef(0);
	const colors = useColors();
	const insets = useSafeAreaInsets();

	const show = useCallback((next: Notice | null) => {
		count.current += 1;
		setNotice(next && { ...next, id: count.current });
		if (next) AccessibilityInfo.announceForAccessibility(next.text);
	}, []);

	useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => setNotice(null), SHOW_MS);
		return () => clearTimeout(timer);
	}, [notice]);

	// The add field keeps the keyboard open, and a notice about it must not end up behind it.
	useEffect(() => {
		const ios = Platform.OS === 'ios';
		const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
			setKeyboard(event.endCoordinates.height),
		);
		const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
			setKeyboard(0),
		);
		return () => {
			shown.remove();
			hidden.remove();
		};
	}, []);

	const action = notice?.action;
	return (
		<SnackbarContext value={show}>
			<LiftContext value={setLift}>{children}</LiftContext>
			{notice ? (
				<Animated.View
					key={notice.id}
					entering={FadeInDown.duration(180)}
					exiting={FadeOutDown.duration(140)}
					style={{
						position: 'absolute',
						left: GUTTER,
						right: GUTTER,
						bottom: Math.max(keyboard + 12, insets.bottom + TAB_BAR_HEIGHT) + lift,
						flexDirection: 'row',
						alignItems: 'center',
						gap: 12,
						paddingHorizontal: 16,
						paddingVertical: 16,
						borderRadius: RADIUS.card,
						backgroundColor: colors.primary,
					}}
				>
					<Typography variant="meta" color="primaryForeground" style={{ flex: 1 }}>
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
								color="primaryForeground"
								style={[underlined(colors.primaryForeground), { fontFamily: FONT.semibold }]}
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
