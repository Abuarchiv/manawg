import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Typography } from '~/components/ui';
import { useColors } from '~/lib/theme';

/** The way into the app: the brand on its colour above, the form on a sheet below. */
export function EntryLayout({
	title,
	hint,
	brand = false,
	children,
}: {
	title: string;
	hint?: string;
	/** Shows the name of the app above the title. */
	brand?: boolean;
	children: ReactNode;
}) {
	const colors = useColors();
	return (
		<View style={{ flex: 1, backgroundColor: colors.accent }}>
			<StatusBar style="dark" />
			<SafeAreaView edges={['top']} style={{ flex: 1 }}>
				<KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
					<ScrollView
						keyboardShouldPersistTaps="handled"
						bounces={false}
						contentContainerStyle={{ flexGrow: 1 }}
					>
						<View style={{ flex: 1, justifyContent: 'flex-end', padding: 24, minHeight: 200 }}>
							<Image
								accessibilityIgnoresInvertColors
								source={require('../../assets/icon-foreground.png')}
								tintColor={colors.accentForeground}
								resizeMode="contain"
								style={{ width: 220, height: 220, marginLeft: -46, marginBottom: -28 }}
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
