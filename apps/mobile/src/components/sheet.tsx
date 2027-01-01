import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SheetSnackbar } from '~/components/snackbar';
import { CloseButton, Typography } from '~/components/ui';
import { GUTTER, TOUCH } from '~/lib/theme';
import { useKeyboardUp } from '~/lib/use-keyboard-up';

/** Content of every sheet: the 28 above leaves room for a photo that looks out over a panel. */
export const SHEET_BODY = { paddingHorizontal: GUTTER, paddingTop: 28, paddingBottom: 24, gap: 20 };

const IOS = Platform.OS === 'ios';

/** Space above the header of a sheet that does not reach the status bar; on iOS it also clears the grabber. */
export const SHEET_HEADER_TOP = 20;

/** An iOS sheet starts this far below the top of the screen; an Android one fills it. */
const SHEET_TOP = IOS ? (initialWindowMetrics?.insets.top ?? 0) + 10 : 0;

/**
 * A full-height sheet: a round close button on the left, the title in the middle, the content, and
 * the one main button at the bottom. The header is part of the content, because the system's own
 * lies on top of it on recent iOS versions.
 */
export function Sheet({
	title,
	close,
	action,
	footer,
	children,
}: {
	title: string;
	/** Name of the button that closes the sheet, for screen readers. */
	close: string;
	/** A round button on the right of the title. */
	action?: ReactNode;
	/** The main button of the sheet; it stays above the keyboard. */
	footer?: ReactNode;
	children: ReactNode;
}) {
	const router = useRouter();
	const insets = useSafeAreaInsets();
	// The keyboard covers the home indicator, so its room goes to the content.
	const bottom = useKeyboardUp() ? 12 : Math.max(insets.bottom, 16);
	const headerTop = IOS ? SHEET_HEADER_TOP : insets.top + 8;
	return (
		<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={SHEET_TOP}>
			{/* On Android the sheet reaches the status bar, also above the green pages with a light one. */}
			{IOS ? null : <StatusBar style="auto" />}
			<SheetHeader
				title={title}
				close={close}
				onClose={() => router.back()}
				action={action}
				top={headerTop}
			/>
			{children}
			{footer ? (
				<View
					style={{
						paddingHorizontal: GUTTER,
						paddingTop: 8,
						paddingBottom: bottom,
					}}
				>
					{footer}
				</View>
			) : null}
			<SheetSnackbar />
		</KeyboardAvoidingView>
	);
}

/** The round close button on the left, the title in the middle; `top` clears the grabber or the status bar. */
export function SheetHeader({
	title,
	close,
	onClose,
	action,
	top,
}: {
	title: string;
	close: string;
	onClose: () => void;
	action?: ReactNode;
	top: number;
}) {
	return (
		// A sheet as tall as its content lays the scroll view over a header that is flattened away.
		<View
			collapsable={false}
			style={{
				flexDirection: 'row',
				alignItems: 'center',
				gap: 8,
				paddingTop: top,
				paddingBottom: 4,
				paddingHorizontal: GUTTER,
			}}
		>
			<CloseButton label={close} onPress={onClose} />
			<Typography
				variant="heading"
				accessibilityRole="header"
				maxFontSizeMultiplier={1.3}
				style={{ flex: 1, textAlign: 'center' }}
			>
				{title}
			</Typography>
			{action ?? <View style={{ width: TOUCH }} />}
		</View>
	);
}
