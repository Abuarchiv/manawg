import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import type { MessageKey } from '@/shared/i18n/message';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, Field, Spoken, Typography } from '~/components/ui';
import { ApiError, api, MAIL_TIMEOUT_MS } from '~/lib/api';
import { useKeepEntries } from '~/lib/confirm';
import { errorFeedback, successFeedback } from '~/lib/haptics';
import { type NativeKey, useT } from '~/lib/i18n';
import type { ReportKind } from '~/lib/open-report';
import { flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIsOpen } from '~/lib/use-is-open';

const REASON_MAX = 500;

function reportError(error: unknown): MessageKey | NativeKey {
	if (!(error instanceof ApiError)) return 'native.reportFailed';
	if (error.status === 0) return 'common.errors.network';
	if (error.status === 404) return 'native.reportGone';
	if (error.status === 429) return 'auth.failure.rateLimit';
	return 'native.reportFailed';
}

/** Reports a person or an entry of the flat to whoever runs the server; see `openReport`. */
export default function Report() {
	const t = useT();
	const flat = useFlat();
	const router = useRouter();
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const { kind, id } = useLocalSearchParams<{ kind: ReportKind; id: string }>();
	const [reason, setReason] = useState('');
	const [error, setError] = useState<MessageKey | NativeKey | null>(null);
	const [busy, setBusy] = useState(false);
	const [sent, setSent] = useState(false);
	useKeepEntries(!sent && !busy && reason.trim() !== '');

	async function submit() {
		if (!reason.trim()) return setError('native.reportReasonMissing');
		setBusy(true);
		setError(null);
		try {
			await api(flatPath(flat, 'reports'), {
				method: 'POST',
				body: { kind, id, reason: reason.trim() },
				memberId: flat.memberId,
				timeoutMs: MAIL_TIMEOUT_MS,
			});
			successFeedback();
			setSent(true);
		} catch (cause) {
			errorFeedback();
			const problem = reportError(cause);
			if (!isOpen()) return show({ text: t(problem) });
			setError(problem);
			setBusy(false);
		}
	}

	return (
		<Sheet
			title={t('native.report')}
			close={t(sent ? 'native.done' : 'native.cancel')}
			footer={
				sent ? (
					<Button size="large" label={t('native.done')} onPress={() => router.back()} />
				) : (
					<Button
						size="large"
						label={t('native.report')}
						incomplete={!reason.trim()}
						busy={busy}
						onPress={() => void submit()}
					/>
				)
			}
		>
			<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={SHEET_BODY}>
				{/* Said here and not in a notice, which would stay hidden behind the sheet below. */}
				{sent ? (
					<>
						<Typography variant="card" accessibilityRole="header">
							{t('native.reportSent')}
						</Typography>
						<Spoken>{t('native.reportSentHint')}</Spoken>
					</>
				) : (
					<>
						<Typography>{t('native.reportIntro')}</Typography>
						<Field
							label={t('native.reportReason')}
							value={reason}
							onChangeText={(text) => {
								setReason(text);
								setError(null);
							}}
							error={error ? t(error) : null}
							editable={!busy}
							maxLength={REASON_MAX}
							multiline
							style={{
								minHeight: 120,
								paddingTop: 12,
								paddingBottom: 12,
								textAlignVertical: 'top',
							}}
						/>
					</>
				)}
			</ScrollView>
		</Sheet>
	);
}
