'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { InstallButton } from '@/components/app/InstallButton';
import { LanguageSwitch } from '@/components/app/LanguageSwitch';
import { useTheme } from '@/components/app/ThemeProvider';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { NativeSelectOption } from '@/components/ui/native-select';
import { ThingTile } from '@/components/ui/thing';
import { SelectRow } from '@/components/wg/SelectRow';
import { SheetBar } from '@/components/wg/SheetBar';
import { AccountWgsSection } from '@/components/wg/settings/AccountWgsSection';
import { FlatCurrency } from '@/components/wg/settings/FlatCurrency';
import { FlatmatesSection } from '@/components/wg/settings/FlatmatesSection';
import { FlatTimeZone } from '@/components/wg/settings/FlatTimeZone';
import { RowButton, RowLink } from '@/components/wg/settings/rows';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import { SETTINGS_TABS } from '@/core/guards/settings-tabs';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { faqUrl } from '@/shared/lib/landing-url';
import { SUPPORT_MAILTO } from '@/shared/lib/support-mailto';
import { parseStoredTheme } from '@/shared/lib/theme';

const THEMES = ['light', 'dark', 'system'] as const;
const THINGS = { notifications: 'mailbox', access: 'keys', data: 'box' } as const;

/** First page of the settings: who lives here, the way to the other pages, and how the app looks. */
export function ProfileTab({
	wg,
	onInvite,
	onOpenMember,
}: {
	wg: WgSummary;
	onInvite: () => void;
	onOpenMember: (memberId: string) => void;
}) {
	const t = useTranslations('settings.profile');
	const tMore = useTranslations('settings.more');
	const m = useMessage();
	const locale = useLocale() as Locale;
	const { theme, setTheme } = useTheme();
	const [helpOpen, setHelpOpen] = useState(false);

	return (
		<div className="flex flex-col gap-6">
			<FlatmatesSection onInvite={onInvite} onOpen={onOpenMember} />
			<AccountWgsSection wg={wg} />
			<nav aria-label={tMore('label')} className="flex flex-col">
				{SETTINGS_TABS.map(({ id, label, hash }) => {
					if (id === 'profile') return null;
					return (
						<RowLink
							key={id}
							href={hash}
							lead={<ThingTile thing={THINGS[id]} size={40} />}
							label={m({ key: label })}
							detail={tMore(id)}
						/>
					);
				})}
			</nav>
			<div className="flex flex-col">
				<SelectRow
					id="appearance"
					label={t('appearance')}
					display={t(`themes.${theme}`)}
					value={theme}
					onChange={(value) => setTheme(parseStoredTheme(value))}
					disabled={false}
				>
					{THEMES.map((value) => (
						<NativeSelectOption key={value} value={value}>
							{t(`themes.${value}`)}
						</NativeSelectOption>
					))}
				</SelectRow>
				<LanguageSwitch variant="row" />
				<FlatCurrency />
				<FlatTimeZone />
			</div>
			<div>
				{/* The app icon stands in for the generic download sign. */}
				<InstallButton
					label={t('install')}
					className="min-h-12 justify-start gap-3 border-0 bg-transparent px-0 text-left text-body before:size-11 before:shrink-0 before:bg-[url(/icon-192.png?v=6)] before:bg-cover before:content-[''] hover:bg-transparent active:bg-transparent [&>svg]:hidden"
				/>
				<RowButton label={t('help')} onClick={() => setHelpOpen(true)} />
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
