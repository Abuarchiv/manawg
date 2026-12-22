import { type ReactNode, useState } from 'react';
import { Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { classifyApiError } from '@/core/http/error-codes';
import type { Message } from '@/shared/i18n/message';
import { Button, Typography } from '~/components/ui';
import { errorCode } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { FONT, GUTTER, useColors } from '~/lib/theme';
import { useRefresh } from '~/lib/use-refresh';

/** iOS draws the tab bar over the content; Android ends the content above it. */
const BOTTOM_ROOM = Platform.OS === 'android' ? 32 : 120;

type Loadable = {
	data: unknown;
	isPending: boolean;
	error: Error | null;
	refetch: () => Promise<unknown>;
};

/** One tab: title, pull to refresh, and the loading and error states of the lists it shows. */
export function Screen({
	title,
	action,
	header,
	queries,
	loadError,
	skeleton,
	children,
}: {
	title: string;
	action?: ReactNode;
	/** Stays in place under the title while the content scrolls. */
	header?: ReactNode;
	queries: Loadable[];
	/** What could not be loaded, without a full stop. */
	loadError: Message;
	/** The shape of the content while its first answer is on the way. */
	skeleton: ReactNode;
	children: () => ReactNode;
}) {
	const colors = useColors();
	const [scrolled, setScrolled] = useState(false);
	const { refreshing, onRefresh } = useRefresh(queries);
	const missing = queries.some((query) => query.data === undefined);
	const error = queries.find((query) => query.error)?.error;
	return (
		<SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
			<View
				style={{
					paddingHorizontal: GUTTER,
					paddingTop: 8,
					paddingBottom: 12,
					gap: 12,
					borderBottomWidth: StyleSheet.hairlineWidth,
					borderBottomColor: scrolled ? colors.border : 'transparent',
				}}
			>
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
					<Typography
						variant="title"
						accessibilityRole="header"
						numberOfLines={2}
						maxFontSizeMultiplier={1.4}
						style={{ flex: 1 }}
					>
						{title}
					</Typography>
					{action}
				</View>
				{header}
			</View>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				scrollEventThrottle={32}
				onScroll={({ nativeEvent }) => setScrolled(nativeEvent.contentOffset.y > 4)}
				keyboardDismissMode="on-drag"
				contentContainerStyle={{
					padding: GUTTER,
					paddingTop: 8,
					paddingBottom: BOTTOM_ROOM,
					gap: 28,
				}}
				refreshControl={
					<RefreshControl
						refreshing={refreshing}
						onRefresh={onRefresh}
						tintColor={colors.mutedForeground}
						colors={[colors.foreground]}
						progressBackgroundColor={colors.card}
					/>
				}
			>
				{missing ? (
					error ? (
						<LoadError lead={loadError} error={error} onRetry={onRefresh} />
					) : (
						skeleton
					)
				) : (
					<>
						{error ? <Outdated error={error} /> : null}
						{children()}
					</>
				)}
			</ScrollView>
		</SafeAreaView>
	);
}

/** Nothing to show yet: what failed, what helps, and the way to try again. */
export function LoadError({
	lead,
	error,
	busy = false,
	onRetry,
}: {
	lead: Message;
	error?: Error;
	busy?: boolean;
	onRetry: () => void;
}) {
	const t = useT();
	const offline = !error || classifyApiError(errorCode(error)) === 'network';
	return (
		<View style={{ gap: 20, paddingTop: 12 }}>
			<View accessibilityRole="alert" style={{ gap: 4 }}>
				<Typography variant="heading">{t(lead)}</Typography>
				<Typography color="mutedForeground">
					{t(offline ? 'common.errors.network' : 'common.errors.retry')}
				</Typography>
			</View>
			<Button
				variant="secondary"
				label={t('shell.errorPage.tryAgain')}
				busy={busy}
				onPress={onRetry}
			/>
		</View>
	);
}

/** A background refresh failed; what is on screen stays usable. */
function Outdated({ error }: { error: Error }) {
	const t = useT();
	const offline = classifyApiError(errorCode(error)) === 'network';
	return (
		<Typography variant="meta" color="mutedForeground" accessibilityRole="alert">
			{t(offline ? 'native.offline' : 'native.outdated')}
		</Typography>
	);
}

export function Section({
	title,
	detail,
	quiet = false,
	children,
}: {
	title: string;
	/** A count at the end of the heading. */
	detail?: string;
	/** For headings that only sort a list, such as days. */
	quiet?: boolean;
	children: ReactNode;
}) {
	return (
		<View style={{ gap: 12 }}>
			<Typography
				variant={quiet ? 'meta' : 'heading'}
				color={quiet ? 'mutedForeground' : 'foreground'}
				accessibilityRole="header"
				style={quiet ? { fontFamily: FONT.semibold, fontSize: 15 } : null}
			>
				{title}
				{detail ? (
					<Typography
						variant="heading"
						color="mutedForeground"
						style={{ fontFamily: FONT.regular }}
					>
						{`  ${detail}`}
					</Typography>
				) : null}
			</Typography>
			{children}
		</View>
	);
}

export function EmptyState({
	title,
	hint,
	children,
}: {
	title: string;
	hint?: string;
	children?: ReactNode;
}) {
	return (
		<View style={{ gap: 6, paddingVertical: 24 }}>
			<Typography variant="heading">{title}</Typography>
			{hint ? <Typography color="mutedForeground">{hint}</Typography> : null}
			{children ? <View style={{ marginTop: 16 }}>{children}</View> : null}
		</View>
	);
}
