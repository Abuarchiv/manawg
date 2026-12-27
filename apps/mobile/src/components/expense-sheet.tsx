import { type Href, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Message, MessageKey } from '@/shared/i18n/message';
import { LoadError } from '~/components/screen';
import { SHEET_BODY, SheetHeader, useSheetHeaderTop } from '~/components/sheet';
import { SheetSnackbar } from '~/components/snackbar';
import { Button, Typography } from '~/components/ui';
import { type NativeKey, useT } from '~/lib/i18n';
import { useColors } from '~/lib/theme';

type Loadable = {
	isPending: boolean;
	isFetching: boolean;
	isFetchedAfterMount: boolean;
	error: Error | null;
	refetch: () => Promise<unknown>;
};

/** Also true while a list from before the sheet opened is read again: the entry may be new in it. */
const isLoading = (query: Loadable) =>
	query.isPending || (query.isFetching && !query.isFetchedAfterMount);

/** Leaves a sheet; one opened by a link has no screen below it to go back to. */
export function useCloseSheet(home: Href = '/expenses') {
	const router = useRouter();
	return () => (router.canGoBack() ? router.back() : router.replace(home));
}

/**
 * A sheet that is as tall as its content: the round close button on the left and the title in the
 * middle, then the content. It scrolls only when the content is taller than the screen, so the
 * height is capped here instead of filled.
 */
export function ExpenseSheet({ title, children }: { title: string; children: ReactNode }) {
	const t = useT();
	const close = useCloseSheet();
	const { height } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const headerTop = useSheetHeaderTop();
	return (
		<View>
			<SheetHeader title={title} close={t('shell.ui.close')} onClose={close} top={headerTop} />
			<ScrollView
				style={{ flexGrow: 0, maxHeight: height * 0.8 }}
				alwaysBounceVertical={false}
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ ...SHEET_BODY, paddingBottom: Math.max(insets.bottom, 24) }}
			>
				{children}
			</ScrollView>
			<SheetSnackbar />
		</View>
	);
}

/** What a sheet shows while its data is on the way, could not be loaded, or is gone. */
export function SheetFallback({
	queries,
	gone,
	lead = { key: 'common.loadError.lead.expenses' },
}: {
	queries: Loadable[];
	gone: NativeKey | MessageKey;
	/** What could not be loaded, without a full stop. */
	lead?: Message;
}) {
	const t = useT();
	const colors = useColors();
	const close = useCloseSheet();
	if (!queries.some((query) => query.error) && queries.some(isLoading)) {
		return (
			<View style={{ minHeight: 160, justifyContent: 'center' }}>
				<ActivityIndicator color={colors.mutedForeground} />
			</View>
		);
	}
	const error = queries.find((query) => query.error)?.error;
	if (error) {
		return (
			<LoadError
				lead={lead}
				error={error}
				onRetry={() => {
					for (const query of queries) void query.refetch();
				}}
			/>
		);
	}
	return (
		<>
			<Typography accessibilityRole="alert" variant="heading">
				{t(gone)}
			</Typography>
			<Button variant="secondary" label={t('native.done')} onPress={close} />
		</>
	);
}
