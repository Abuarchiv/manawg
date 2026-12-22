import type { ReactNode } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { classifyApiError } from '@/core/http/error-codes';
import type { Message } from '@/shared/i18n/message';
import { Button, Card, Typography } from '~/components/ui';
import { errorCode } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { useColors } from '~/lib/theme';
import { useRefresh } from '~/lib/use-refresh';

type Loadable = { isPending: boolean; error: Error | null; refetch: () => Promise<unknown> };

/** One tab: title, pull to refresh, and the loading and error states of the lists it shows. */
export function Screen({
	title,
	action,
	queries,
	loadError,
	children,
	footer,
}: {
	title: string;
	action?: ReactNode;
	queries: Loadable[];
	/** What could not be loaded, without a full stop. */
	loadError: Message;
	children: () => ReactNode;
	footer?: ReactNode;
}) {
	const colors = useColors();
	const { refreshing, onRefresh } = useRefresh(queries);
	const pending = queries.some((query) => query.isPending);
	const error = queries.find((query) => query.error)?.error;
	return (
		<SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
			<View
				style={{
					flexDirection: 'row',
					alignItems: 'center',
					gap: 12,
					minHeight: 52,
					paddingHorizontal: 16,
				}}
			>
				<Typography
					variant="title"
					accessibilityRole="header"
					numberOfLines={1}
					style={{ flex: 1 }}
				>
					{title}
				</Typography>
				{action}
			</View>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				contentContainerStyle={{ padding: 16, paddingTop: 8, paddingBottom: 120, gap: 20 }}
				refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
			>
				{error ? <LoadError lead={loadError} error={error} onRetry={onRefresh} /> : null}
				{pending ? error ? null : <ActivityIndicator style={{ marginTop: 48 }} /> : children()}
			</ScrollView>
			{footer}
		</SafeAreaView>
	);
}

function LoadError({ lead, error, onRetry }: { lead: Message; error: Error; onRetry: () => void }) {
	const t = useT();
	const offline = classifyApiError(errorCode(error)) === 'network';
	const detail: Message = { key: offline ? 'common.errors.network' : 'common.errors.retry' };
	return (
		<Card style={{ padding: 14, gap: 12 }}>
			<Typography accessibilityRole="alert" variant="meta" color="destructiveText">
				{t({ key: 'common.loadError.withDetail', values: { lead, detail } })}
			</Typography>
			<Button variant="outline" label={t('shell.errorPage.tryAgain')} onPress={onRetry} />
		</Card>
	);
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<View style={{ gap: 8 }}>
			<Typography variant="heading" accessibilityRole="header">
				{title}
			</Typography>
			{children}
		</View>
	);
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
	return (
		<View style={{ alignItems: 'center', gap: 4, paddingVertical: 48 }}>
			<Typography style={{ fontWeight: '600', textAlign: 'center' }}>{title}</Typography>
			{hint ? (
				<Typography variant="meta" color="mutedForeground" style={{ textAlign: 'center' }}>
					{hint}
				</Typography>
			) : null}
		</View>
	);
}
