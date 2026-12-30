import { type Href, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Message, MessageKey } from '@/shared/i18n/message';
import { LoadError } from '~/components/screen';
import { SHEET_BODY, SHEET_HEADER_TOP, SheetHeader } from '~/components/sheet';
import { SheetSnackbar } from '~/components/snackbar';
import { Button, Row, Spoken, Typography } from '~/components/ui';
import { type NativeKey, useT } from '~/lib/i18n';
import { useColors } from '~/lib/theme';
import { useIsOpen } from '~/lib/use-is-open';
import { useLoadFailure, useRefresh } from '~/lib/use-refresh';

type Loadable = {
	data: unknown;
	isPending: boolean;
	isFetching: boolean;
	isFetchedAfterMount: boolean;
	error: Error | null;
	refetch: () => Promise<unknown>;
};

/** Also true while a list from before the sheet opened is read again: the entry may be new in it. */
const isLoading = (query: Loadable) =>
	query.isPending || (query.isFetching && !query.isFetchedAfterMount);

/** Leaves a sheet that is still open; one opened by a link has no screen below it to go back to. */
export function useCloseSheet(home: Href = '/expenses') {
	const router = useRouter();
	const isOpen = useIsOpen();
	return () => {
		if (!isOpen()) return;
		if (router.canGoBack()) router.back();
		else router.replace(home);
	};
}

/**
 * A sheet that is as tall as its content: the round close button on the left and the title in the
 * middle, then the content. It scrolls only when the content is taller than the screen, so the
 * height is capped here instead of filled.
 */
export function ExpenseSheet({
	title,
	home,
	children,
}: {
	title: string;
	/** The page behind a sheet that was opened by a link. */
	home?: Href;
	children: ReactNode;
}) {
	const t = useT();
	const close = useCloseSheet(home);
	const { height } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	return (
		<View>
			<SheetHeader
				title={title}
				close={t('shell.ui.close')}
				onClose={close}
				top={SHEET_HEADER_TOP}
			/>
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
	const { refreshing, onRefresh } = useRefresh(queries);
	const error = useLoadFailure(queries);
	if (!error && queries.some(isLoading)) {
		return (
			<View style={{ minHeight: 160, justifyContent: 'center' }}>
				<ActivityIndicator color={colors.mutedForeground} />
			</View>
		);
	}
	if (error) {
		return <LoadError lead={lead} error={error} busy={refreshing} onRetry={onRefresh} />;
	}
	return (
		<>
			<Spoken variant="heading">{t(gone)}</Spoken>
			<Button variant="secondary" label={t('native.done')} onPress={close} />
		</>
	);
}

/** One answer of a sheet: what it is on the left, the answer on the right. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
	return (
		<View accessible>
			{/* With large text the answer moves below instead of breaking inside a word. */}
			<Row style={{ flexWrap: 'wrap', alignContent: 'center', rowGap: 0, minHeight: 48 }}>
				<Typography style={{ maxWidth: '100%' }}>{label}</Typography>
				<Typography variant="strong" style={{ flexGrow: 1, maxWidth: '100%', textAlign: 'right' }}>
					{children}
				</Typography>
			</Row>
		</View>
	);
}
