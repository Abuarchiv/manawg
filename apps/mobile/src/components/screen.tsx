import { useIsFocused, useRouter, useScrollToTop } from 'expo-router';
import { type ReactNode, type RefObject, useRef } from 'react';
import { Platform, RefreshControl, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { initialWindowMetrics, SafeAreaView } from 'react-native-safe-area-context';
import { classifyApiError } from '@/core/http/error-codes';
import type { Message } from '@/shared/i18n/message';
import { SectionHead } from '~/components/section-head';
import { useSnackbarLift } from '~/components/snackbar';
import { AddButton, Button, MemberAvatar, ROUND_MAIN, Tappable, Typography } from '~/components/ui';
import { errorCode } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { usePeople } from '~/lib/people';
import { useFlat } from '~/lib/session';
import { GUTTER, TOUCH, useColors } from '~/lib/theme';
import { useAnnounce } from '~/lib/use-announce';
import { useLoadFailure, useRefresh } from '~/lib/use-refresh';

/** The tab bar on iOS is drawn over the content and the round main action stands above it. */
const IOS_TAB_BAR = 49;
const SECTION_GAP = 20;

/** Room the tab bar takes at the bottom of a page: only where it is drawn over the content. */
export const TAB_BAR_ROOM =
	// Not from the hook: inside a tab its bottom inset already has the bar in it.
	Platform.OS === 'ios' ? (initialWindowMetrics?.insets.bottom ?? 0) + IOS_TAB_BAR : 0;

type Loadable = {
	data: unknown;
	isPending: boolean;
	error: Error | null;
	refetch: () => Promise<unknown>;
};

/**
 * One tab: the title with the own face at the right, pull to refresh, the loading and error states
 * of the lists it shows, and the round main action of the page at the bottom right above the tab bar.
 */
export function Screen({
	title,
	header,
	main,
	queries,
	loadError,
	skeleton,
	scroll,
	children,
}: {
	title: string;
	/** Stays in place under the title while the content scrolls. */
	header?: ReactNode;
	/** The one main action of the page; its label is the name for screen readers. */
	main?: { label: string; onPress: () => void };
	queries: Loadable[];
	/** What could not be loaded, without a full stop. */
	loadError: Message;
	/** The shape of the content while its first answer is on the way. */
	skeleton: ReactNode;
	/** For a page that moves its content itself. */
	scroll?: RefObject<ScrollViewInstance | null>;
	children: () => ReactNode;
}) {
	const colors = useColors();
	// All tabs are built at the start, and only the one in view may speak.
	const seen = useIsFocused();
	const { refreshing, onRefresh } = useRefresh(queries);
	const missing = queries.some((query) => query.data === undefined);
	const error = useLoadFailure(queries);
	useSnackbarLift(main ? ROUND_MAIN + 16 : 0);
	// The tab in view, tapped again: back to the top.
	const own = useRef<ScrollViewInstance>(null);
	const page = scroll ?? own;
	useScrollToTop(page);
	return (
		<SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
			<View style={{ paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 12, gap: 12 }}>
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: TOUCH }}>
					<Typography
						variant="title"
						accessibilityRole="header"
						numberOfLines={2}
						maxFontSizeMultiplier={1.4}
						style={{ flex: 1 }}
					>
						{title}
					</Typography>
					<OwnFace />
				</View>
				{header}
			</View>
			<ScrollView
				ref={page}
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="on-drag"
				contentContainerStyle={{
					paddingHorizontal: GUTTER,
					paddingTop: 8,
					paddingBottom: TAB_BAR_ROOM + (main ? ROUND_MAIN + 32 : 24),
					gap: SECTION_GAP,
				}}
				refreshControl={
					<RefreshControl
						refreshing={refreshing}
						onRefresh={onRefresh}
						tintColor={colors.mutedForeground}
						colors={[colors.foreground]}
						progressBackgroundColor={colors.secondary}
					/>
				}
			>
				{missing ? (
					error ? (
						<LoadError
							lead={loadError}
							error={error}
							busy={refreshing}
							seen={seen}
							onRetry={onRefresh}
						/>
					) : (
						skeleton
					)
				) : (
					<>
						{error ? <Outdated error={error} seen={seen} /> : null}
						{children()}
					</>
				)}
			</ScrollView>
			{main ? (
				<View
					pointerEvents="box-none"
					style={{ position: 'absolute', right: GUTTER, bottom: TAB_BAR_ROOM + 16 }}
				>
					<AddButton label={main.label} onPress={main.onPress} />
				</View>
			) : null}
		</SafeAreaView>
	);
}

/** The own face in the header: the way to the account and the flat's settings. */
export function OwnFace() {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const { find } = usePeople();
	const name = find(flat.memberId)?.name;
	if (!name) return null;
	return (
		<Tappable
			accessibilityRole="button"
			accessibilityLabel={t('shell.header.settingsLabel')}
			onPress={() => router.navigate('/account')}
			style={{ width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' }}
		>
			<MemberAvatar name={name} size={36} />
		</Tappable>
	);
}

/** Nothing to show yet: what failed, what helps, and the way to try again. */
export function LoadError({
	lead,
	error,
	busy = false,
	seen = true,
	onRetry,
}: {
	lead: Message;
	error?: Error;
	busy?: boolean;
	/** False while the page is out of view, where it must not speak. */
	seen?: boolean;
	onRetry: () => void;
}) {
	const t = useT();
	const offline = !error || classifyApiError(errorCode(error)) === 'network';
	const failed = t(lead);
	const help = t(offline ? 'common.errors.network' : 'common.errors.retry');
	useAnnounce(seen && !busy ? `${failed}\n${help}` : null, true);
	return (
		<View style={{ gap: 20, paddingTop: 12 }}>
			<View accessibilityRole="alert" style={{ gap: 4 }}>
				<Typography variant="heading">{failed}</Typography>
				<Typography color="mutedForeground">{help}</Typography>
			</View>
			<Button
				variant="secondary"
				label={t('shell.errorPage.tryAgain')}
				busy={busy}
				onPress={onRetry}
				style={{ alignSelf: 'flex-start' }}
			/>
		</View>
	);
}

/** A background refresh failed; what is on screen stays usable. */
function Outdated({ error, seen }: { error: Error; seen: boolean }) {
	const t = useT();
	const offline = classifyApiError(errorCode(error)) === 'network';
	const text = t(offline ? 'native.offline' : 'native.outdated');
	useAnnounce(seen ? text : null, true);
	return (
		<Typography variant="meta" color="mutedForeground" accessibilityRole="alert">
			{text}
		</Typography>
	);
}

/** A heading and what belongs under it, 12 apart; sections are 24 apart. */
export function Section({
	title,
	action,
	onAction,
	children,
}: {
	title: string;
	action?: string;
	onAction?: () => void;
	children: ReactNode;
}) {
	return (
		<View style={{ gap: 12 }}>
			<SectionHead {...(action && onAction ? { action, onAction } : {})}>{title}</SectionHead>
			{children}
		</View>
	);
}
