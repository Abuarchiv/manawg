'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon, CopyIcon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/Toast';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { Group, Row, RowLink } from '@/components/wg/settings/rows';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import { type AccountWg, fetchAccountWgs } from '@/core/infra/account-wgs';
import { copyText } from '@/core/utils/clipboard';

/** This flat with its code and the account's other ones, so switching never needs the browser's back button. */
export function AccountWgsSection({ wg }: { wg: WgSummary }) {
	const t = useTranslations('settings.accountWgs');
	const toast = useToast();
	const [others, setOthers] = useState<AccountWg[]>([]);
	const [copied, setCopied] = useState(false);

	async function copyCode(): Promise<void> {
		if (await copyText(wg.shareCode)) {
			setCopied(true);
			toast.success(t('codeCopied'));
		} else toast.error(t('codeCopyFailed'));
	}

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
		<Group title={t('title')} hint={t('codeHint')}>
			<div>
				<Row
					lead={<ThingTile thing="keys" size={48} />}
					label={wg.name}
					detail={<span className="font-mono tracking-[0.05em]">{wg.shareCode}</span>}
				>
					<Button
						type="button"
						variant="secondary"
						size="icon"
						className="ml-auto size-11"
						aria-label={t('copyCode')}
						onClick={() => void copyCode()}
					>
						{copied ? (
							<CheckIcon className="motion-safe:animate-story-check" aria-hidden />
						) : (
							<CopyIcon aria-hidden />
						)}
					</Button>
				</Row>
				{others.map((other) => (
					<RowLink
						key={other.id}
						href={`/wg/${encodeURIComponent(other.code)}`}
						lead={<ThingTile thing="keys" size={48} />}
						label={other.name}
						detail={<span className="font-mono tracking-[0.05em]">{other.code}</span>}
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
