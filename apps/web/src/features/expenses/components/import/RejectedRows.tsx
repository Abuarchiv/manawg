'use client';

import { useTranslations } from 'next-intl';
import { describeRejectedRowReason, type RejectedRow } from '@/features/expenses/import-parsers';
import { useMessage } from '@/shared/i18n/message';

/** The rows the parser could not read, each with its line and reason, behind a disclosure. */
export function RejectedRows({ rejected }: { rejected: readonly RejectedRow[] }) {
	const t = useTranslations('expenses-import.preview');
	const renderMessage = useMessage();
	return (
		<details>
			<summary className="flex min-h-11 w-fit cursor-pointer list-none items-center rounded-lg text-sm font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
				{t('rejectedDetails')}
			</summary>
			<ul className="flex flex-col gap-1 text-sm">
				{rejected.map((row) => (
					<li key={row.line} className="[overflow-wrap:anywhere]">
						{t('rejectedRow', {
							line: String(row.line),
							description: row.description,
							reason: renderMessage(describeRejectedRowReason(row.reason)),
						})}
					</li>
				))}
			</ul>
		</details>
	);
}
