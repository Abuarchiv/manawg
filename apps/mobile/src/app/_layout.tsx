import '~/lib/polyfills';
import { MonaSans_400Regular } from '@expo-google-fonts/mona-sans/400Regular';
import { MonaSans_600SemiBold } from '@expo-google-fonts/mona-sans/600SemiBold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LoadError } from '~/components/screen';
import { SnackbarProvider } from '~/components/snackbar';
import { UpdateRequired } from '~/components/update-required';
import { I18nProvider } from '~/lib/i18n';
import { takePendingInvite } from '~/lib/pending-invite';
import { queryClient } from '~/lib/queries';
import { SessionProvider, useSession } from '~/lib/session';
import { useColors, useScheme } from '~/lib/theme';
import { useAccountSync } from '~/lib/use-account-sync';
import { useAppVersion } from '~/lib/use-app-version';
import { usePushTap } from '~/lib/use-push-tap';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const [fontsLoaded, fontError] = useFonts({
		MonaSans_400Regular,
		MonaSans_600SemiBold,
		Newsreader_400Regular,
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
	const colors = useColors();
	const { outdated } = useAppVersion();
	useAccountSync();
	usePushTap();
	const router = useRouter();
	const loading = state.status === 'loading' && !outdated;
	const signedIn = state.status === 'signedIn';

	useEffect(() => {
		if (!loading) SplashScreen.hide();
	}, [loading]);

	// A guest of an invitation signed up and comes back to it, also after the app was closed.
	useEffect(() => {
		if (!signedIn) return;
		void takePendingInvite().then((token) => token && router.navigate(`/invite/${token}`));
	}, [signedIn, router]);

	if (outdated) return <UpdateRequired />;
	if (state.status === 'loading') return null;
	if (state.status === 'unknown') return <SessionUnknown />;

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
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={flatOpen}>
				<Stack.Screen name="(tabs)" />
				<Stack.Screen name="new-expense" options={{ presentation: 'modal' }} />
				<Stack.Screen name="new-chore" options={{ presentation: 'modal' }} />
				<Stack.Screen name="chore/[id]" options={{ presentation: 'modal' }} />
				<Stack.Screen name="new-post" options={{ presentation: 'modal' }} />
				<Stack.Screen name="post/[id]" options={{ presentation: 'modal' }} />
				<Stack.Screen name="calendar" options={{ presentation: 'modal' }} />
				<Stack.Screen name="new-event" options={{ presentation: 'modal' }} />
				<Stack.Screen name="event/[id]" options={shortSheet} />
				<Stack.Screen name="absences" options={shortSheet} />
				<Stack.Screen name="new-absence" options={{ presentation: 'modal' }} />
				<Stack.Screen name="member/[id]" options={shortSheet} />
				<Stack.Screen name="expense/[id]" options={shortSheet} />
				<Stack.Screen name="item/[id]" options={shortSheet} />
				<Stack.Screen name="settle/[memberId]" options={shortSheet} />
				<Stack.Screen name="recurring/index" options={{ presentation: 'modal' }} />
				<Stack.Screen name="recurring/shares" options={shortSheet} />
				<Stack.Screen name="recurring/[id]" options={shortSheet} />
				<Stack.Screen name="new-recurring" options={{ presentation: 'modal' }} />
				<Stack.Screen name="account" options={{ presentation: 'modal' }} />
				<Stack.Screen name="report" options={{ presentation: 'modal' }} />
			</Stack.Protected>
			<Stack.Protected guard={signedIn && !flatOpen}>
				<Stack.Screen name="flats" />
			</Stack.Protected>
			<Stack.Protected guard={signedIn}>
				<Stack.Screen name="delete-account" options={{ presentation: 'modal' }} />
			</Stack.Protected>
			<Stack.Protected guard={!signedIn}>
				<Stack.Screen name="sign-in" />
			</Stack.Protected>
			{/* Last, so that nothing but a link leads here. */}
			<Stack.Screen name="invite/[token]" />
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
