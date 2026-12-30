import { useState } from 'react';
import { ScrollView } from 'react-native';
import type { MessageKey } from '@/shared/i18n/message';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { Button, Field, Typography } from '~/components/ui';
import { ApiError } from '~/lib/api';
import { errorFeedback } from '~/lib/haptics';
import { forgetHiddenMembers } from '~/lib/hidden-members';
import { useT } from '~/lib/i18n';
import { forgetRecurringHints } from '~/lib/recurring-hints';
import { useSession } from '~/lib/session';
import { useIsOpen } from '~/lib/use-is-open';

/** Small letters and an "i" without its Turkish dot count as well. */
const folded = (word: string) => word.trim().toUpperCase().replaceAll('İ', 'I');

function deleteError(error: unknown): MessageKey {
	if (!(error instanceof ApiError)) return 'settings.accountDelete.failed';
	if (error.status === 401) return 'settings.accountDelete.signInAgain';
	if (error.status === 429) return 'common.errors.rateLimited';
	if (error.code === 'account_deletion_unavailable') return 'settings.accountDelete.unavailable';
	// Without a clear answer the server may have deleted it all the same.
	if (error.status === 0 || error.code === 'account_deletion_outcome_unconfirmed') {
		return 'settings.accountDelete.unknownOutcome';
	}
	return 'settings.accountDelete.failed';
}

/** Deletes the account after the word was typed, from inside a flat or without one. */
export default function DeleteAccount() {
	const t = useT();
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const { state, deleteAccount, refresh } = useSession();
	const [typed, setTyped] = useState('');
	const [error, setError] = useState<MessageKey | null>(null);
	const [busy, setBusy] = useState(false);
	const word = t('settings.accountDelete.confirmWord');
	const armed = folded(typed) === folded(word);

	async function submit() {
		if (!armed || busy) return;
		setBusy(true);
		setError(null);
		try {
			const flats = state.status === 'signedIn' ? state.flats : [];
			const status = await deleteAccount();
			const members = flats.map((flat) => flat.memberId);
			void forgetHiddenMembers(members);
			void forgetRecurringHints(members);
			show({
				text: t(
					status === 'pending'
						? 'entry.public.accountDeletion.body'
						: 'entry.public.accountDeleted.body',
				),
			});
		} catch (cause) {
			errorFeedback();
			const problem = deleteError(cause);
			if (!isOpen()) return show({ text: t(problem) });
			setError(problem);
			setBusy(false);
		}
	}

	return (
		<Sheet
			title={t('settings.accountDelete.confirm')}
			close={t('native.cancel')}
			footer={
				error === 'settings.accountDelete.signInAgain' ? (
					<Button
						size="large"
						variant="secondary"
						label={t('settings.accountDelete.signInAgainBtn')}
						onPress={() => void refresh()}
					/>
				) : (
					<Button
						size="large"
						variant="destructiveSolid"
						label={t('settings.accountDelete.confirm')}
						disabled={!armed}
						busy={busy}
						onPress={() => void submit()}
					/>
				)
			}
		>
			<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={SHEET_BODY}>
				<Typography>{t('settings.accountDelete.dialogBody')}</Typography>
				<Typography>{t('native.deleteKeepsName')}</Typography>
				<Field
					label={t('settings.accountDelete.typeWord', { word })}
					value={typed}
					onChangeText={(text) => {
						setTyped(text);
						setError(null);
					}}
					error={error ? t(error) : null}
					editable={!busy}
					autoCapitalize="characters"
					autoCorrect={false}
					autoComplete="off"
					returnKeyType="done"
				/>
			</ScrollView>
		</Sheet>
	);
}
