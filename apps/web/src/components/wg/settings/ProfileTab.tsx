'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { InstallButton } from '@/components/app/InstallButton';
import { LanguageSwitch } from '@/components/app/LanguageSwitch';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { BellIcon, DownloadIcon, KeyIcon } from '@/components/ui/icons';
import { SheetBar } from '@/components/wg/SheetBar';
import { FlatmatesSection } from '@/components/wg/settings/FlatmatesSection';
import { Group, RowIcon, RowLink } from '@/components/wg/settings/rows';
import { ThemeChoice } from '@/components/wg/settings/ThemeChoice';
import { SETTINGS_TABS } from '@/core/guards/settings-tabs';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { faqUrl } from '@/shared/lib/landing-url';
import { SUPPORT_MAILTO } from '@/shared/lib/support-mailto';

const ICONS = { notifications: BellIcon, access: KeyIcon, data: DownloadIcon } as const;

/** First page of the settings: who lives here, the way to the other pages, and how the app looks. */
export function ProfileTab({
	onInvite,
	onOpenMember,
}: {
	onInvite: () => void;
	onOpenMember: (memberId: string) => void;
}) {
	const t = useTranslations('settings.profile');
	const tMore = useTranslations('settings.more');
	const m = useMessage();
	const locale = useLocale() as Locale;
	const [helpOpen, setHelpOpen] = useState(false);

	return (
		<div className="flex flex-col gap-6">
			<FlatmatesSection onInvite={onInvite} onOpen={onOpenMember} />
			<nav aria-label={tMore('label')} className="flex flex-col">
				{SETTINGS_TABS.map(({ id, label, hash }) => {
					if (id === 'profile') return null;
					const Icon = ICONS[id];
					return (
						<RowLink
							key={id}
							href={hash}
							lead={
								<RowIcon>
									<Icon />
								</RowIcon>
							}
							label={m({ key: label })}
							detail={tMore(id)}
						/>
					);
				})}
			</nav>
			<Group title={t('appearance')}>
				<ThemeChoice />
			</Group>
			<Group title={t('language')}>
				{/* Four names in one line need this much room; on a narrow phone they stand in two rows. */}
				<div
					className={cn(
						'@container @max-[19.5rem]:*:data-[slot=toggle-group]:grid @max-[19.5rem]:*:data-[slot=toggle-group]:grid-cols-2',
					)}
				>
					<LanguageSwitch variant="segmented" />
				</div>
			</Group>
			<div className="flex flex-wrap items-center justify-between gap-3">
				{/* The app icon stands in for the generic download sign. */}
				<InstallButton
					label={t('install')}
					className="min-h-12 justify-start gap-3 border-0 bg-transparent px-0 text-left text-body before:size-11 before:shrink-0 before:rounded-[0.7rem] before:bg-[url(/icon-192.png)] before:bg-cover before:content-[''] hover:bg-transparent active:bg-transparent [&>svg]:hidden"
				/>
				<Button
					type="button"
					variant="secondary"
					className="ml-auto px-5"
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
