'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import { whenOnline } from '@/shared/lib/when-online';

const QR_SIZE = 248;

const QRCode = dynamic(
	whenOnline(() => import('react-qr-code')),
	{ ssr: false },
);

/** Shows the invitation link as a code, for flatmates who are in the same room. */
export function InviteQrButton({
	url,
	onShown,
	...button
}: { url: string | undefined; onShown?: () => void } & Pick<
	ComponentProps<typeof Button>,
	'variant' | 'size' | 'className'
>) {
	const t = useTranslations('entry.share');
	return (
		<Drawer onOpenChange={(open) => open && onShown?.()}>
			<DrawerTrigger render={<Button type="button" disabled={!url} {...button} />}>
				{t('qr')}
			</DrawerTrigger>
			<DrawerContent>
				<SheetBar title={t('qrTitle')} />
				<div className="flex flex-col items-center gap-5 px-5 pt-3 pb-[max(2rem,env(safe-area-inset-bottom))]">
					{url && (
						<div
							role="img"
							aria-label={t('qrAlt')}
							// Square from the start, so the sheet does not grow when the code has loaded.
							className="aspect-square w-[280px] max-w-full rounded-3xl bg-white p-4"
						>
							<QRCode value={url} size={QR_SIZE} level="M" className="h-auto w-full" />
						</div>
					)}
					<p className="max-w-72 text-center text-body text-balance">{t('qrHint')}</p>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
