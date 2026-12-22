import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Message } from '@/shared/i18n/message';
import { Button, Typography } from '~/components/ui';
import { type NativeKey, useT } from '~/lib/i18n';
import { useColors } from '~/lib/theme';

type Loadable = { isPending: boolean; error: Error | null; refetch: () => Promise<unknown> };

/** Leaves a sheet; one opened by a link has no screen below it to go back to. */
export function useCloseSheet() {
	const router = useRouter();
	return () => (router.canGoBack() ? router.back() : router.replace('/expenses'));
}

/**
 * The body of a sheet that is as tall as its content. It scrolls only when the content is taller
 * than the screen, so the height is capped here instead of filled.
 */
export function ExpenseSheet({ children }: { children: ReactNode }) {
	const { height } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	return (
		<ScrollView
			style={{ flexGrow: 0, maxHeight: height * 0.88 }}
			alwaysBounceVertical={false}
			contentContainerStyle={{
				padding: 20,
				paddingTop: 32,
				paddingBottom: Math.max(insets.bottom, 20),
				gap: 24,
			}}
		>
			{children}
		</ScrollView>
	);
}

/** What a sheet shows while its data is on the way, could not be loaded, or is gone. */
export function SheetFallback({ queries, gone }: { queries: Loadable[]; gone: NativeKey }) {
	const t = useT();
	const colors = useColors();
	const close = useCloseSheet();
	const failed = queries.some((query) => query.error);
	if (!failed && queries.some((query) => query.isPending)) {
		return (
			<View style={{ minHeight: 160, justifyContent: 'center' }}>
				<ActivityIndicator color={colors.mutedForeground} />
			</View>
		);
	}
	const lead: Message = { key: 'common.loadError.lead.expenses' };
	return (
		<>
			<Typography accessibilityRole="alert" variant="heading">
				{failed
					? t({
							key: 'common.loadError.withDetail',
							values: { lead, detail: { key: 'common.errors.retry' } },
						})
					: t(gone)}
			</Typography>
			{failed ? (
				<Button
					label={t('shell.errorPage.tryAgain')}
					onPress={() => {
						for (const query of queries) void query.refetch();
					}}
				/>
			) : (
				<Button variant="secondary" label={t('native.done')} onPress={close} />
			)}
		</>
	);
}
