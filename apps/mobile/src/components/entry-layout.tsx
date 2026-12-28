import { useNavigation } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
	BackHandler,
	Image,
	Keyboard,
	KeyboardAvoidingView,
	type LayoutChangeEvent,
	ScrollView,
	type ScrollViewInstance,
	TextInput,
	useWindowDimensions,
	View,
	type ViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glyph } from '~/components/glyph';
import { Tappable, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { FONT, GUTTER, InkContext, STAGE, STAGE_INK, useColors } from '~/lib/theme';

/** The engravings of the website's entry pages, white lines on a transparent ground (`public/entry`). */
const PLATES = {
	house: require('../../assets/entry/house.webp'),
	ship: require('../../assets/entry/ship.webp'),
	sandal: require('../../assets/entry/sandal.webp'),
};
/** Width over height of every engraving. */
const PLATE_RATIO = 1.5;
type Plate = keyof typeof PLATES;

/** The sheet covers this much of the stage; the engraving stands on it. */
const SHEET_OVERLAP = 32;
const STAGE_FOOT = 52;
/** The label of a field and a little air above it. */
const LABEL_ROOM = 48;
/** The engraving goes where the stage is narrower than 14 rem. */
const NARROW = 224;

/**
 * Size of the one large sentence on every page, the way `Headline` of the web app does it: the
 * longest word decides, so it fits the column in one piece.
 */
function headlineSize(text: string, column: number, vw: number) {
	const longest = Math.max(...text.split(/\s+/).map((word) => [...word].length));
	const fit = Math.floor(column / (longest * 0.5));
	return Math.max(28, Math.round(Math.min(40, 10.3 * vw, fit)));
}

/** The glass mark, as wide as `size`; the clear room around it in the file stays outside the box. */
function BrandMark({ size }: { size: number }) {
	const scale = size / 563;
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={{ width: size, height: 452 * scale }}
		>
			<Image
				accessibilityIgnoresInvertColors
				source={require('../../assets/icon-foreground.png')}
				// Android scales a large picture down without smoothing otherwise.
				resizeMethod="resize"
				style={{
					position: 'absolute',
					left: -230 * scale,
					top: -286 * scale,
					width: 1024 * scale,
					height: 1024 * scale,
				}}
			/>
		</View>
	);
}

/**
 * One engraving across the stage. It stands on the sheet; where the room is too low for it, it
 * begins below the words and the sheet covers the rest. With hardly any room it stays away.
 */
function StagePlate({ plate, tall }: { plate: Plate; tall: boolean }) {
	const [room, setRoom] = useState({ width: 0, height: 0 });
	const height = ((112 / PLATE_RATIO) * room.width) / 100;
	const width = height * PLATE_RATIO;
	return (
		<View
			onLayout={({ nativeEvent }: LayoutChangeEvent) => setRoom(nativeEvent.layout)}
			style={{ flex: 1, minHeight: tall ? 176 : 80 }}
		>
			{room.width >= NARROW && room.height >= 78 ? (
				<Image
					accessible={false}
					accessibilityIgnoresInvertColors
					source={PLATES[plate]}
					resizeMode="contain"
					style={{
						position: 'absolute',
						left: (room.width - width) / 2,
						top: Math.max(0, room.height + 28 - height),
						width,
						height,
					}}
				/>
			) : null}
		</View>
	);
}

/**
 * The way into the app: brand bar, the headline and one engraving on the green stage, the form on a
 * white sheet that ends at the bottom of the screen and holds the main button in thumb reach.
 */
export function EntryLayout({
	title,
	hint,
	plate,
	tall = false,
	onBack,
	children,
}: {
	title: string;
	/** A line above the form, on the sheet. */
	hint?: string;
	plate: Plate;
	/** The engraving gets its own room below the words instead of standing beside them. */
	tall?: boolean;
	onBack?: () => void;
	children: ReactNode;
}) {
	const colors = useColors();
	const t = useT();
	const scroll = useRef<ScrollViewInstance>(null);
	const content = useRef<ViewInstance>(null);
	const { width } = useWindowDimensions();
	const [stageWidth, setStageWidth] = useState(width - 2 * GUTTER);
	const fontSize = headlineSize(title, stageWidth, width / 100);

	// The steps of the entry are not screens, so the back key of Android would close the app. The
	// focus counts when the key is pressed: a page that a guard puts up gets no focus event.
	const navigation = useNavigation();
	useEffect(() => {
		if (!onBack) return;
		const pressed = BackHandler.addEventListener('hardwareBackPress', () => {
			if (!navigation.isFocused()) return false;
			onBack();
			return true;
		});
		return () => pressed.remove();
	}, [onBack, navigation]);

	/**
	 * The form ends with its button, which would otherwise stay behind the keyboard. With large text
	 * or on a small phone both do not fit; then the field being typed in counts.
	 */
	const showForm = useCallback(() => {
		const field = TextInput.State.currentlyFocusedInput();
		if (!field) return scroll.current?.scrollToEnd();
		scroll.current?.measure((_x, _y, _width, room) =>
			content.current?.measure((_x, _y, _width, height, _pageX, top) =>
				field.measure((_x, _y, _width, _height, _pageX, fieldTop) =>
					scroll.current?.scrollTo({
						y: Math.max(0, Math.min(height - room, fieldTop - top - LABEL_ROOM)),
					}),
				),
			),
		);
	}, []);
	useEffect(() => {
		const shown = Keyboard.addListener('keyboardDidShow', showForm);
		return () => shown.remove();
	}, [showForm]);

	return (
		<View style={{ flex: 1, backgroundColor: STAGE }}>
			<StatusBar style="light" />
			<SafeAreaView edges={['top']} style={{ flex: 1 }}>
				<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
					<ScrollView
						ref={scroll}
						innerViewRef={content}
						keyboardShouldPersistTaps="handled"
						bounces={false}
						// Android makes room for the keyboard only after `keyboardDidShow`.
						onLayout={() => {
							if (Keyboard.isVisible()) showForm();
						}}
						contentContainerStyle={{ flexGrow: 1 }}
					>
						<InkContext.Provider value={STAGE_INK}>
							<View
								onLayout={({ nativeEvent }: LayoutChangeEvent) =>
									setStageWidth(nativeEvent.layout.width - 2 * GUTTER)
								}
								style={{ flex: 1, paddingHorizontal: GUTTER, paddingBottom: STAGE_FOOT }}
							>
								<View
									style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 }}
								>
									{onBack ? (
										<Tappable
											accessibilityRole="button"
											accessibilityLabel={t('shell.back')}
											onPress={onBack}
											style={{
												width: 44,
												height: 44,
												marginLeft: -4,
												borderRadius: 22,
												alignItems: 'center',
												justifyContent: 'center',
												backgroundColor: 'rgba(255,255,255,0.18)',
											}}
										>
											<Glyph name="chevronLeft" size={24} color="#ffffff" />
										</Tappable>
									) : null}
									<View
										accessible
										accessibilityLabel="ManaWG"
										style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}
									>
										<BrandMark size={32} />
										<Typography variant="heading" accessibilityElementsHidden>
											ManaWG
										</Typography>
									</View>
								</View>
								<View style={{ paddingTop: 12, gap: 8 }}>
									<Typography
										variant="headline"
										accessibilityRole="header"
										maxFontSizeMultiplier={1.3}
										style={{
											fontFamily: FONT.serif,
											fontSize,
											lineHeight: Math.round(fontSize * 1.04),
											letterSpacing: 0,
										}}
									>
										{title}
									</Typography>
								</View>
								<StagePlate plate={plate} tall={tall} />
							</View>
						</InkContext.Provider>
						<SafeAreaView
							edges={['bottom']}
							style={{
								marginTop: -SHEET_OVERLAP,
								paddingHorizontal: GUTTER,
								paddingTop: GUTTER,
								paddingBottom: GUTTER,
								gap: 16,
								backgroundColor: colors.background,
								borderTopLeftRadius: 32,
								borderTopRightRadius: 32,
								borderCurve: 'continuous',
							}}
						>
							{hint ? <Typography>{hint}</Typography> : null}
							{children}
						</SafeAreaView>
					</ScrollView>
				</KeyboardAvoidingView>
			</SafeAreaView>
		</View>
	);
}
