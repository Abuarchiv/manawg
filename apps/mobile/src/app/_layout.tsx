import '~/lib/polyfills';
import { MonaSans_400Regular } from '@expo-google-fonts/mona-sans/400Regular';
import { MonaSans_600SemiBold } from '@expo-google-fonts/mona-sans/600SemiBold';
import { Newsreader_400Regular } from '@expo-google-fonts/newsreader/400Regular';
import { QueryClientProvider } from '@tanstack/react-query';
import { reloadAppAsync } from 'expo';
import Constants from 'expo-constants';
import { randomUUID } from 'expo-crypto';
import { useFonts } from 'expo-font';
import {
	DarkTheme,
	DefaultTheme,
	type ErrorBoundaryProps,
	Stack,
	ThemeProvider,
	useRouter,
	useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode, useEffect, useState } from 'react';
import { Dimensions, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LoadError } from '~/components/screen';
import { SnackbarProvider } from '~/components/snackbar';
import { UpdateRequired } from '~/components/update-required';
import { API_URL } from '~/lib/config';
import { I18nProvider, locale } from '~/lib/i18n';
import { takePendingInvite } from '~/lib/pending-invite';
import { queryClient } from '~/lib/queries';
import { SessionProvider, useSession } from '~/lib/session';
import { reportErrorScreen, startTelemetry, trackScreen } from '~/lib/telemetry';
import { useColors, useScheme } from '~/lib/theme';
import { useAccountSync } from '~/lib/use-account-sync';
import { useAppVersion } from '~/lib/use-app-version';
import { usePushTap } from '~/lib/use-push-tap';

SplashScreen.preventAutoHideAsync();

if (Platform.OS === 'android' || Platform.OS === 'ios') {
	startTelemetry({
		platform: Platform.OS,
		// 600 dp on the short side is where Android itself starts to call a screen a tablet.
		tablet:
			Platform.OS === 'ios'
				? Platform.isPad
				: Math.min(Dimensions.get('screen').width, Dimensions.get('screen').height) >= 600,
		locale,
		appVersion: Constants.expoConfig?.version ?? '',
		build: String(
			(Platform.OS === 'ios'
				? Constants.expoConfig?.ios?.buildNumber
				: Constants.expoConfig?.android?.versionCode) ?? '',
		),
		apiUrl: API_URL,
		randomUUID,
	});
}

/** Stands in for the whole app, so nothing of the layout below is around it. */
export function ErrorBoundary({ error }: ErrorBoundaryProps) {
	useEffect(() => {
		SplashScreen.hide();
		reportErrorScreen(error);
	}, [error]);
	return (
		<I18nProvider>
			<StatusBar style="auto" />
			<Centered>
				<LoadError
					lead={{ key: 'shell.errorPage.somethingWrong' }}
					error={error}
					// A fresh start, because what broke the screen may still be in memory.
					onRetry={() => void reloadAppAsync()}
				/>
			</Centered>
		</I18nProvider>
	);
}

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
	const flatOpen = signedIn && state.flat !== null;
	useScreenViews(!outdated && (signedIn || state.status === 'signedOut'), flatOpen);

	useEffect(() => {
		if (!loading) SplashScreen.hide();
	}, [loading]);

	// A guest of an invitation signed up and comes back to it, also after the app was closed.
	useEffect(() => {
		if (!signedIn) return;
		void takePendingInvite().then(
			(token) =>
				token &&
				router.navigate({ pathname: '/invite/[token]', params: { token, returning: '1' } }),
		);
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
	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={flatOpen}>
				<Stack.Screen name="(tabs)" />
				<Stack.Screen name="new-expense" options={{ presentation: 'modal' }} />
				<Stack.Screen name="new-chore" options={{ presentation: 'modal' }} />
				<Stack.Screen name="chore/[id]" options={{ presentation: 'modal' }} />
				<Stack.Screen name="member/[id]" options={shortSheet} />
				<Stack.Screen name="expense/[id]" options={shortSheet} />
				<Stack.Screen name="item/[id]" options={shortSheet} />
				<Stack.Screen name="settle/[memberId]" options={shortSheet} />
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

/**
 * Counts each screen once it is on; before the router is ready it has no segments. The app starts on
 * the tabs and leaves them at once without an open flat, so nobody has seen them then.
 */
function useScreenViews(ready: boolean, flatOpen: boolean) {
	const segments: string[] = useSegments();
	const seen = ready && (flatOpen || segments[0] !== '(tabs)');
	const route = seen ? segments.join('/') : '';
	useEffect(() => {
		if (route) trackScreen(route.split('/'));
	}, [route]);
}

/** The first check of the session got no answer: offer a retry instead of a sign-in form. */
function SessionUnknown() {
	const { refresh } = useSession();
	const [busy, setBusy] = useState(false);
	return (
		<Centered>
			<LoadError
				lead={{ key: 'entry.public.loadFailed' }}
				busy={busy}
				onRetry={() => {
					setBusy(true);
					void refresh().finally(() => setBusy(false));
				}}
			/>
		</Centered>
	);
}

function Centered({ children }: { children: ReactNode }) {
	const colors = useColors();
	return (
		<View
			style={{
				flex: 1,
				justifyContent: 'center',
				padding: 24,
				backgroundColor: colors.background,
			}}
		>
			{children}
		</View>
	);
}
