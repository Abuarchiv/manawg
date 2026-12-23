'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { InstallButton } from '@/components/app/InstallButton';
import { LanguageSwitch } from '@/components/app/LanguageSwitch';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import { FlatmatesSection } from '@/components/wg/settings/FlatmatesSection';
import { Group, RowLink } from '@/components/wg/settings/rows';
import { ThemeChoice } from '@/components/wg/settings/ThemeChoice';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { faqUrl } from '@/shared/lib/landing-url';
import { SUPPORT_MAILTO } from '@/shared/lib/support-mailto';

/** Makes the segmented control below it a full pill. */
const STRIP = '*:data-[slot=toggle-group]:rounded-[1.75rem] *:data-[slot=toggle-group]:p-1';

export function ProfileTab({
	onInvite,
	onOpenMember,
}: {
	onInvite: () => void;
	onOpenMember: (memberId: string) => void;
}) {
	const t = useTranslations('settings.profile');
	const locale = useLocale() as Locale;
	const [helpOpen, setHelpOpen] = useState(false);

	return (
		<div className="flex flex-col gap-5.5">
			<FlatmatesSection onInvite={onInvite} onOpen={onOpenMember} />
			<div className="border-t pt-4.5">
				<Group title={t('appearance')}>
					<ThemeChoice />
				</Group>
			</div>
			<Group title={t('language')}>
				{/* Four names in one line need this much room; on a narrow phone they stand in two rows. */}
				<div
					className={cn(
						STRIP,
						'@container @max-[19.5rem]:*:data-[slot=toggle-group]:grid @max-[19.5rem]:*:data-[slot=toggle-group]:grid-cols-2',
					)}
				>
					<LanguageSwitch variant="segmented" />
				</div>
			</Group>
			<div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
				{/* The app icon stands in for the generic download sign. */}
				<InstallButton
					label={t('install')}
					className="min-h-12 justify-start gap-3 border-0 bg-transparent px-0 text-left text-body before:size-11 before:shrink-0 before:rounded-[0.7rem] before:bg-[url(/icon-192.png)] before:bg-cover before:content-[''] hover:bg-transparent active:bg-transparent [&>svg]:hidden"
				/>
				<Button
					type="button"
					variant="secondary"
					className="ml-auto min-h-11 px-5"
					onClick={() => setHelpOpen(true)}
				>
					{t('help')}
				</Button>
			</div>
			<Drawer open={helpOpen} onOpenChange={setHelpOpen}>
				<DrawerContent>
					<SheetBar title={t('help')} />
					<div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
						<RowLink href={faqUrl(locale)} label={t('faq')} external />
						{SUPPORT_MAILTO && <RowLink href={SUPPORT_MAILTO} label={t('reportProblem')} />}
						<p className="pt-3 text-meta text-muted-foreground">
							{t('version', { version: process.env.NEXT_PUBLIC_APP_VERSION ?? '' })}
						</p>
					</div>
				</DrawerContent>
			</Drawer>
		</div>
	);
}
