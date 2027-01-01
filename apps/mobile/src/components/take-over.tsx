import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { choreActionErrorMessage } from '@/features/chores/chore-errors';
import type { Chore } from '@/features/chores/components/chore-types';
import { useSnackbar } from '~/components/snackbar';
import { Button } from '~/components/ui';
import { NETWORK_ERROR_CODE } from '~/lib/api-errors';
import { useT } from '~/lib/i18n';
import { useFlat } from '~/lib/session';
import { useChoreActions } from '~/lib/use-chore-actions';

/** The words beside the button: large text takes the line for itself, and the button moves below. */
export function useBesideTakeOver() {
	const { fontScale } = useWindowDimensions();
	return { flex: 1, flexBasis: 120 * fontScale };
}

/** Puts the member on a chore nobody is on, or on one a flatmate left waiting, and offers to undo it. */
export function TakeOverButton({
	chore,
	variant = 'secondary',
}: {
	chore: Chore;
	variant?: 'primary' | 'secondary';
}) {
	const t = useT();
	const flat = useFlat();
	const show = useSnackbar();
	const { save, reload } = useChoreActions();
	const [busy, setBusy] = useState(false);

	const refused = (code: string) =>
		show({
			text: t(
				choreActionErrorMessage(
					{ key: 'chores.errors.takeOverSubject' },
					{ error: code, status: code === NETWORK_ERROR_CODE ? 0 : 400 },
				),
			),
		});

	async function takeOver() {
		show(null);
		setBusy(true);
		const code = await save(chore, { assignedMemberId: flat.memberId });
		setBusy(false);
		if (code !== null) {
			refused(code);
			void reload(chore.id);
			return;
		}
		show({
			text: t('chores.actions.takenOver', { title: chore.title }),
			action: { label: t('shell.ui.undo'), onPress: () => void giveBack() },
		});
	}

	async function giveBack() {
		const now = await reload(chore.id);
		// Someone else has moved it on meanwhile.
		if (now?.assignedMemberId !== flat.memberId) return refused('chore_changed');
		const code = await save(now, {
			assignedMemberId: chore.assignedMemberId,
			// Taking over closed the swap request of the other person.
			...(chore.swapRequested ? { reopenSwapRequest: true } : {}),
		});
		if (code !== null) refused(code);
	}

	return (
		<Button
			variant={variant}
			label={t('chores.row.takeOver')}
			accessibilityLabel={t('chores.row.takeOverAria', { title: chore.title })}
			busy={busy}
			onPress={() => void takeOver()}
		/>
	);
}
