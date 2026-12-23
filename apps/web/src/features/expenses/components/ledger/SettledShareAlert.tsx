import { useLocale, useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatEuroCents } from '@/core/utils/money';
import type { ChangedSettledShare } from '@/features/expenses/expense-split-input';
import type { MemberRef } from '@/shared/lib/member-types';
import { SETTLED_ALERT_ID } from './save-blocker';

/** Paid shares the edit would change; the server refuses that, so saving is blocked until then. */
export function SettledShareAlert({
	shares,
	members,
	currency,
}: {
	shares: readonly ChangedSettledShare[];
	members: readonly MemberRef[];
	currency: string;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-form.split');
	const tCommon = useTranslations('common');
	if (shares.length === 0) return null;
	return (
		<Alert
			id={SETTLED_ALERT_ID}
			tabIndex={-1}
			variant="destructive"
			className="outline-none focus-visible:ring-3 focus-visible:ring-ring"
		>
			<AlertDescription className="flex flex-col gap-1">
				{shares.map((share) => (
					<span key={share.debtorMemberId}>
						{t('settledShareLocked', {
							name:
								members.find((member) => member.id === share.debtorMemberId)?.name ??
								tCommon('unknownPerson'),
							previous: formatEuroCents(share.previousCents, currency, { locale }),
							removed: share.nextCents === null ? 'yes' : 'other',
							next:
								share.nextCents === null
									? ''
									: formatEuroCents(share.nextCents, currency, { locale }),
						})}
					</span>
				))}
			</AlertDescription>
		</Alert>
	);
}
