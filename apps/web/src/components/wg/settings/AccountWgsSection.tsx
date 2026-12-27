'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { Group, RowLink } from '@/components/wg/settings/rows';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import { type AccountWg, fetchAccountWgs } from '@/core/infra/account-wgs';

/** The account's other flats, so switching never needs the browser's back button. */
export function AccountWgsSection({ wg }: { wg: WgSummary }) {
	const t = useTranslations('settings.accountWgs');
	const [others, setOthers] = useState<AccountWg[]>([]);

	useEffect(() => {
		let active = true;
		void fetchAccountWgs().then((res) => {
			if (!active || !res.ok) return;
			setOthers(res.wgs.filter((other) => other.code !== wg.shareCode));
		});
		return () => {
			active = false;
		};
	}, [wg.shareCode]);

	return (
		<Group title={t('title')}>
			<div>
				{others.map((other) => (
					<RowLink
						key={other.id}
						href={`/wg/${encodeURIComponent(other.code)}`}
						lead={<ThingTile thing="keys" size={48} />}
						label={other.name}
					/>
				))}
				<RowLink
					href="/login"
					lead={
						<span className="flex size-12 shrink-0 items-center justify-center">
							<ThingPhoto thing="box" box={52} />
						</span>
					}
					label={t('addAnother')}
				/>
			</div>
		</Group>
	);
}
