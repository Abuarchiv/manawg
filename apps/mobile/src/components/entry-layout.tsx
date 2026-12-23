import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useRef } from 'react';
import {
	Image,
	Keyboard,
	KeyboardAvoidingView,
	ScrollView,
	type ScrollViewInstance,
	View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Glyph } from '~/components/glyph';
import { Tappable, Typography } from '~/components/ui';
import { useT } from '~/lib/i18n';
import { useColors } from '~/lib/theme';

/** The way into the app: the brand on its colour above, the form on a sheet below. After
 * the first step the sheet takes the rest of the screen. */
export function EntryLayout({
	title,
	hint,
	brand = false,
	onBack,
	children,
}: {
	title: string;
	hint?: string;
	/** Shows the name of the app above the title. */
	brand?: boolean;
	onBack?: () => void;
	children: ReactNode;
}) {
	const colors = useColors();
	const t = useT();
	const scroll = useRef<ScrollViewInstance>(null);

	// The form ends with its button, which would otherwise stay behind the keyboard.
	useEffect(() => {
		const shown = Keyboard.addListener('keyboardDidShow', () => scroll.current?.scrollToEnd());
		return () => shown.remove();
	}, []);

	// Steps after the first are for typing, so the mark steps back.
	const mark = brand ? 220 : 132;
	return (
		<View style={{ flex: 1, backgroundColor: colors.accent }}>
			<StatusBar style="dark" />
			<SafeAreaView edges={['top']} style={{ flex: 1 }}>
				<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
					{onBack ? (
						<Tappable
							accessibilityRole="button"
							accessibilityLabel={t('shell.back')}
							onPress={onBack}
							style={{
								width: 48,
								height: 48,
								marginLeft: 12,
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							<Glyph name="caretLeft" size={24} color={colors.accentForeground} />
						</Tappable>
					) : null}
					<ScrollView
						ref={scroll}
						keyboardShouldPersistTaps="handled"
						bounces={false}
						// Android makes room for the keyboard only after `keyboardDidShow`.
						onLayout={() => {
							if (Keyboard.isVisible()) scroll.current?.scrollToEnd();
						}}
						contentContainerStyle={{ flexGrow: 1 }}
					>
						<View
							style={{
								flex: 1,
								justifyContent: 'flex-end',
								padding: 24,
								minHeight: brand ? 200 : 0,
							}}
						>
							<Image
								accessibilityIgnoresInvertColors
								source={require('../../assets/icon-foreground.png')}
								tintColor={colors.accentForeground}
								resizeMode="contain"
								style={{
									width: mark,
									height: mark,
									marginLeft: -mark * 0.21,
									marginBottom: -mark * 0.12,
								}}
							/>
							{brand ? (
								<Typography variant="display" color="accentForeground">
									ManaWG
								</Typography>
							) : null}
							<Typography
								variant={brand ? 'heading' : 'title'}
								color="accentForeground"
								accessibilityRole="header"
							>
								{title}
							</Typography>
							{hint ? (
								<Typography color="accentForeground" style={{ marginTop: 6 }}>
									{hint}
								</Typography>
							) : null}
						</View>
						<View
							style={{
								flexGrow: brand ? 0 : 1,
								backgroundColor: colors.card,
								borderTopLeftRadius: 28,
								borderTopRightRadius: 28,
								borderCurve: 'continuous',
							}}
						>
							<SafeAreaView edges={['bottom']} style={{ padding: 24, gap: 16 }}>
								{children}
							</SafeAreaView>
						</View>
					</ScrollView>
				</KeyboardAvoidingView>
			</SafeAreaView>
		</View>
	);
}
