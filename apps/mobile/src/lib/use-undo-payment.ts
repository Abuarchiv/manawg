import { useQueryClient } from '@tanstack/react-query';
import { cashVoidError } from '@/features/expenses/components/debts/settlement-errors';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

/** Takes a recorded payment back, so its debt is open again. Either side of it may do that. */
export function useUndoPayment() {
	const t = useT();
	const flat = useFlat();
	const client = useQueryClient();
	const show = useSnackbar();
	const idempotent = useIdempotent();

	return async (paymentId: string) => {
		try {
			await idempotent('undo', sameBody(paymentId), (idempotencyKey) =>
				api(flatPath(flat, `payments/manual/${paymentId}`), {
					method: 'DELETE',
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			show({ text: t('native.settleUndone') });
		} catch (cause) {
			show({ text: t(cashVoidError(errorCode(cause))) });
		} finally {
			void client.invalidateQueries({ queryKey: flatKey(flat, 'expenses') });
			void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
		}
	};
}
