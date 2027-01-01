import { useFocusEffect, useIsFocused } from 'expo-router';
import {
	createContext,
	type Dispatch,
	type ReactNode,
	type SetStateAction,
	use,
	useCallback,
	useEffect,
	useRef,
	useState,
} from 'react';
import { AccessibilityInfo, Keyboard, Platform, Pressable, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography, underlined } from '~/components/ui';
import { FONT, GUTTER, RADIUS, useColors } from '~/lib/theme';

type Notice = { text: string; action?: { label: string; onPress: () => void } };

const SHOW_MS = 6_000;
/** With a screen reader the button has to be found first; the bar is the last thing on the page. */
const SHOW_SPOKEN_MS = 30_000;
/** With a gap: the bar floats on iOS and is taller on Android. */
const TAB_BAR_HEIGHT = Platform.OS === 'ios' ? 72 : 92;

type Shown = {
	notice: (Notice & { id: number }) | null;
	/** Height of the open keyboard, else 0. */
	keyboard: number;
	dismiss: () => void;
};

const ShownContext = createContext<Shown>({ notice: null, keyboard: 0, dismiss: () => {} });
const SnackbarContext = createContext<(notice: Notice | null) => void>(() => {});
const LiftContext = createContext<Dispatch<SetStateAction<number>>>(() => {});

/** Keeps notices above something fixed at the bottom of the page: a field, the round main action. */
export function useSnackbarLift(height: number) {
	const setLift = use(LiftContext);
	// Tabs stay mounted, so only the one on screen counts; added up, because the next tab can come
	// into focus before the last one loses it.
	useFocusEffect(
		useCallback(() => {
			setLift((lift) => lift + height);
			return () => setLift((lift) => lift - height);
		}, [setLift, height]),
	);
}

/** Shows one short notice above the tab bar; a new one replaces the old one, null removes it. */
export function useSnackbar() {
	return use(SnackbarContext);
}

export function SnackbarProvider({ children }: { children: ReactNode }) {
	const [notice, setNotice] = useState<Shown['notice']>(null);
	const [keyboard, setKeyboard] = useState(0);
	const [lift, setLift] = useState(0);
	const count = useRef(0);
	const insets = useSafeAreaInsets();
	const dismiss = useCallback(() => setNotice(null), []);

	const show = useCallback((next: Notice | null) => {
		count.current += 1;
		setNotice(next && { ...next, id: count.current });
		if (next)
			AccessibilityInfo.announceForAccessibility(
				[next.text, next.action?.label].filter(Boolean).join('\n'),
			);
	}, []);

	useEffect(() => {
		if (!notice) return;
		let timer = setTimeout(dismiss, SHOW_MS);
		let gone = false;
		if (notice.action) {
			void AccessibilityInfo.isScreenReaderEnabled().then((spoken) => {
				if (!spoken || gone) return;
				clearTimeout(timer);
				timer = setTimeout(dismiss, SHOW_SPOKEN_MS);
			});
		}
		return () => {
			gone = true;
			clearTimeout(timer);
		};
	}, [notice, dismiss]);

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

	return (
		<SnackbarContext value={show}>
			<ShownContext value={{ notice, keyboard, dismiss }}>
				<LiftContext value={setLift}>{children}</LiftContext>
				<NoticeBar rest={insets.bottom + TAB_BAR_HEIGHT} lift={lift} />
			</ShownContext>
		</SnackbarContext>
	);
}

/**
 * The notice once more inside a sheet: on iOS a sheet lies above everything the root draws, so one
 * that stays open after an action would hide the answer. A notice from before the sheet stays below.
 */
export function SheetSnackbar() {
	const { notice } = use(ShownContext);
	const insets = useSafeAreaInsets();
	const focused = useIsFocused();
	const [before] = useState(notice?.id);
	if (Platform.OS !== 'ios' || !focused || notice?.id === before) return null;
	return <NoticeBar rest={Math.max(insets.bottom, 16)} />;
}

/** The notice itself, `rest` above the bottom edge or just above the keyboard. */
function NoticeBar({ rest, lift = 0 }: { rest: number; lift?: number }) {
	const { notice, keyboard, dismiss } = use(ShownContext);
	const insets = useSafeAreaInsets();
	const colors = useColors();
	const action = notice?.action;
	// Android measures the keyboard from the navigation bar, not from the edge of the screen.
	const keys = keyboard && Platform.OS === 'android' ? keyboard + insets.bottom : keyboard;
	return (
		// Placed by a view of its own, which must not be flattened away: when a sheet closes, the page
		// sets its lift while the notice fades in, and a view that is being animated misses that.
		<View
			collapsable={false}
			pointerEvents="box-none"
			style={{
				position: 'absolute',
				left: GUTTER,
				right: GUTTER,
				bottom: Math.max(keys + 12, rest) + lift,
			}}
		>
			{notice ? (
				<Animated.View
					key={notice.id}
					entering={FadeInDown.duration(180)}
					exiting={FadeOutDown.duration(140)}
					style={{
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
								dismiss();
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
		</View>
	);
}
