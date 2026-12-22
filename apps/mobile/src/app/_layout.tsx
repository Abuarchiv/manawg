import '~/lib/polyfills';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SnackbarProvider } from '~/components/snackbar';
import { Button, Typography } from '~/components/ui';
import { I18nProvider, useT } from '~/lib/i18n';
import { queryClient } from '~/lib/queries';
import { SessionProvider, useSession } from '~/lib/session';
import { useColors, useScheme } from '~/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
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
	const loading = state.status === 'loading';

	useEffect(() => {
		if (!loading) SplashScreen.hide();
	}, [loading]);

	if (loading) return null;
	if (state.status === 'unknown') return <SessionUnknown />;

	const signedIn = state.status === 'signedIn';
	const flatOpen = signedIn && state.flat !== null;
	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={flatOpen}>
				<Stack.Screen name="(tabs)" />
				<Stack.Screen
					name="new-expense"
					options={{ presentation: 'modal', headerShown: true, title: t('expenses.page.add') }}
				/>
				<Stack.Screen
					name="account"
					options={{
						presentation: 'modal',
						headerShown: true,
						title: t('settings.accessTab.account'),
					}}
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
	const t = useT();
	return (
		<View
			style={{
				flex: 1,
				justifyContent: 'center',
				gap: 16,
				padding: 24,
				backgroundColor: colors.background,
			}}
		>
			<Typography style={{ textAlign: 'center' }}>{t('entry.public.loadFailed')}</Typography>
			<Typography variant="meta" color="mutedForeground" style={{ textAlign: 'center' }}>
				{t('common.errors.network')}
			</Typography>
			<Button label={t('entry.public.recheck')} onPress={() => void refresh()} />
		</View>
	);
}
