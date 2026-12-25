'use client';

import { useTranslations } from 'next-intl';
import { FlatList } from '@/components/entry/FlatList';
import { Button } from '@/components/ui/button';
import type { AccountWg } from '@/core/infra/account-wgs';

interface ChooseStepProps {
	accountWgs: AccountWg[];
	interactive: boolean;
	busy: boolean;
	onCreate: () => void;
	onJoin: () => void;
}

export function ChooseStep({ accountWgs, interactive, busy, onCreate, onJoin }: ChooseStepProps) {
	const t = useTranslations('entry.start');
	const hasFlats = accountWgs.length > 0;
	return (
		<div className="flex flex-col gap-6">
			{hasFlats && (
				<section>
					<h2 id="your-wgs-heading" className="sr-only">
						{t('yourFlats')}
					</h2>
					<FlatList flats={accountWgs} labelledBy="your-wgs-heading" />
				</section>
			)}
			<div className="flex flex-col gap-2.5">
				<Button
					size="lg"
					variant={hasFlats ? 'secondary' : 'default'}
					disabled={!interactive || busy}
					onClick={onCreate}
				>
					{t('createNew')}
				</Button>
				<Button size="lg" variant="secondary" disabled={!interactive || busy} onClick={onJoin}>
					{t('joinInvite')}
				</Button>
			</div>
		</div>
	);
}
