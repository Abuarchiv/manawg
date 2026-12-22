import '~/lib/polyfills';
import {
	Figtree_400Regular,
	Figtree_500Medium,
	Figtree_600SemiBold,
	Figtree_700Bold,
	Figtree_800ExtraBold,
	useFonts,
} from '@expo-google-fonts/figtree';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LoadError } from '~/components/screen';
import { SnackbarProvider } from '~/components/snackbar';
import { Tappable, Typography } from '~/components/ui';
import { I18nProvider, useT } from '~/lib/i18n';
import { queryClient } from '~/lib/queries';
import { SessionProvider, useSession } from '~/lib/session';
import { FONT, TOUCH, useColors, useScheme } from '~/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const [fontsLoaded, fontError] = useFonts({
		Figtree_400Regular,
		Figtree_500Medium,
		Figtree_600SemiBold,
		Figtree_700Bold,
		Figtree_800ExtraBold,
	});
	const scheme = useScheme();
	const colors = useColors();
	const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
	const theme = {
		...base,
		colors: {
			...base.colors,
			primary: colors.foreground,
			background: colors.background,
			card: colors.background,
			text: colors.foreground,
			border: colors.border,
		},
	};
	// The splash screen is still up; with a font error the system font takes over.
	if (!fontsLoaded && !fontError) return null;
	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<ThemeProvider value={theme}>
				<QueryClientProvider client={queryClient}>
					<I18nProvider>
						<SessionProvider>
							<SnackbarProvider>
								<StatusBar style="auto" />
								<Navigation />
							</SnackbarProvider>
						</SessionProvider>
					</I18nProvider>
				</QueryClientProvider>
			</ThemeProvider>
		</GestureHandlerRootView>
	);
}

function Navigation() {
	const { state } = useSession();
	const t = useT();
	const router = useRouter();
	const colors = useColors();
	const loading = state.status === 'loading';

	useEffect(() => {
		if (!loading) SplashScreen.hide();
	}, [loading]);

	if (loading) return null;
	if (state.status === 'unknown') return <SessionUnknown />;

	const signedIn = state.status === 'signedIn';
	const sheet = (close: string) =>
		({
			presentation: 'modal',
			headerShown: true,
			headerTitleAlign: 'center',
			headerLeft: () => (
				<Tappable
					accessibilityRole="button"
					onPress={() => router.back()}
					style={{
						minHeight: TOUCH,
						justifyContent: 'center',
						paddingHorizontal: Platform.OS === 'ios' ? 6 : 16,
					}}
				>
					<Typography maxFontSizeMultiplier={1.3}>{close}</Typography>
				</Tappable>
			),
		}) as const;
	// As tall as its content, for something to read or one decision.
	const shortSheet = {
		presentation: 'formSheet',
		sheetAllowedDetents: 'fitToContents',
		sheetGrabberVisible: true,
		sheetCornerRadius: 28,
		contentStyle: { backgroundColor: colors.background },
	} as const;
	const flatOpen = signedIn && state.flat !== null;
	return (
		<Stack
			screenOptions={{
				headerShown: false,
				headerShadowVisible: false,
				headerTitleStyle: { fontFamily: FONT.bold, fontSize: 17 },
			}}
		>
			<Stack.Protected guard={flatOpen}>
				<Stack.Screen name="(tabs)" />
				<Stack.Screen
					name="new-expense"
					options={{ ...sheet(t('expenses-form.actions.cancel')), title: t('native.newExpense') }}
				/>
				<Stack.Screen
					name="new-chore"
					options={{ ...sheet(t('expenses-form.actions.cancel')), title: t('native.newChore') }}
				/>
				<Stack.Screen name="expense/[id]" options={shortSheet} />
				<Stack.Screen name="settle/[memberId]" options={shortSheet} />
				<Stack.Screen
					name="account"
					options={{ ...sheet(t('native.done')), title: t('native.flatAndAccount') }}
				/>
			</Stack.Protected>
			<Stack.Protected guard={signedIn && !flatOpen}>
				<Stack.Screen name="flats" />
			</Stack.Protected>
			<Stack.Protected guard={!signedIn}>
				<Stack.Screen name="sign-in" />
			</Stack.Protected>
		</Stack>
	);
}

/** The first check of the session got no answer: offer a retry instead of a sign-in form. */
function SessionUnknown() {
	const { refresh } = useSession();
	const colors = useColors();
	const [busy, setBusy] = useState(false);
	return (
		<View
			style={{
				flex: 1,
				justifyContent: 'center',
				padding: 24,
				backgroundColor: colors.background,
			}}
		>
			<LoadError
				lead={{ key: 'entry.public.loadFailed' }}
				busy={busy}
				onRetry={() => {
					setBusy(true);
					void refresh().finally(() => setBusy(false));
				}}
			/>
		</View>
	);
}
