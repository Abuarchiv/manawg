'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerClose, DrawerContent } from '@/components/ui/drawer';
import { DownloadIcon, MoreVerticalIcon, ShareIcon } from '@/components/ui/icons';
import { SheetBar } from '@/components/wg/SheetBar';
import posthog from '@/shared/lib/analytics';
import { cn } from '@/shared/lib/cn';
import {
	type BeforeInstallEvent,
	isAppInstalled,
	isIosLikeDevice,
	subscribeInstall,
	triggerInstall,
} from '@/shared/lib/pwa-install';

// A step carries the sign of the browser only where it has to be found by eye.
const STEPS = {
	ios: [
		{ icon: ShareIcon, title: 'ios.share.title', detail: 'ios.share.detail' },
		{ title: 'ios.home.title', detail: 'ios.home.detail' },
		{ title: 'ios.add.title', detail: 'ios.add.detail' },
	],
	android: [
		{ icon: MoreVerticalIcon, title: 'android.menu.title', detail: 'android.menu.detail' },
		{ title: 'android.install.title', detail: 'android.install.detail' },
		{ title: 'android.confirm.title' },
	],
	desktop: [
		{ icon: DownloadIcon, title: 'desktop.install.title', detail: 'desktop.install.detail' },
		{ title: 'desktop.confirm.title' },
	],
} as const satisfies Record<
	string,
	readonly { icon?: typeof ShareIcon; title: string; detail?: string }[]
>;

type Props = {
	variant?: 'primary' | 'outline';
	className?: string;
	label: string;
};

export function InstallButton({ variant = 'outline', className, label }: Props) {
	const t = useTranslations('shell.install');
	const [event, setEvent] = useState<BeforeInstallEvent | null>(null);
	const [platform, setPlatform] = useState<keyof typeof STEPS>('desktop');
	const [installed, setInstalled] = useState(false);
	const [stepsOpen, setStepsOpen] = useState(false);

	useEffect(() => {
		if (isAppInstalled()) {
			setInstalled(true);
			return;
		}

		const ua = window.navigator.userAgent.toLowerCase();
		if (isIosLikeDevice(window.navigator)) setPlatform('ios');
		else if (/android/.test(ua)) setPlatform('android');

		return subscribeInstall((ev) => {
			setEvent(ev);
			if (!ev && isAppInstalled()) setInstalled(true);
		});
	}, []);

	if (installed) return null;

	const click = async () => {
		// iOS has no install API and other browsers may not offer one now: show the steps instead.
		const result = event && platform !== 'ios' ? await triggerInstall() : 'unavailable';
		if (result === 'accepted') setInstalled(true);
		else if (result === 'unavailable') {
			posthog.capture('prompt_step', { prompt: 'install', step: 'opened' });
			setStepsOpen(true);
		}
	};

	return (
		<>
			<Button
				type="button"
				onClick={click}
				variant={variant === 'primary' ? 'default' : 'outline'}
				className={className}
			>
				{label}
			</Button>
			<Drawer open={stepsOpen} onOpenChange={setStepsOpen}>
				<DrawerContent>
					<SheetBar title={t('title')} />
					<div className="@container flex flex-col gap-5 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
						<HomeScreen />
						{platform === 'ios' && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && (
							<p className="text-body text-pretty">{t('ios.push')}</p>
						)}
						<ol className="flex flex-col gap-4">
							<Steps platform={platform} />
						</ol>
						<DrawerClose render={<Button size="lg" className="w-full" />}>{t('done')}</DrawerClose>
					</div>
				</DrawerContent>
			</Drawer>
		</>
	);
}

function Steps({ platform }: { platform: keyof typeof STEPS }) {
	const t = useTranslations('shell.install');
	return STEPS[platform].map((step) => {
		const Icon = 'icon' in step ? step.icon : undefined;
		const detail = 'detail' in step ? step.detail : undefined;
		return (
			<li key={step.title} className="leading-snug">
				<span className="block text-body font-semibold text-pretty">
					{t(step.title)}
					{Icon && <Icon aria-hidden className="ml-1.5 inline size-5 align-text-bottom" />}
				</span>
				{detail && (
					<span className="block text-sm text-pretty text-muted-foreground">{t(detail)}</span>
				)}
			</li>
		);
	});
}

/**
 * The upper part of a phone whose home screen has just received the app. It makes room for the steps
 * on a low screen and next to enlarged text.
 */
function HomeScreen() {
	const other = 'aspect-square rounded-[0.85rem] bg-secondary';
	return (
		<div
			aria-hidden
			className="h-44 shrink-0 overflow-hidden rounded-2xl bg-secondary pt-6 @max-[16rem]:hidden [@media(max-height:600px)]:hidden"
		>
			<div className="mx-auto w-64 rounded-t-[2.5rem] border-[6px] border-b-0 border-foreground/85 bg-background px-4 pt-3">
				<div className="mx-auto mb-5 h-4 w-16 rounded-full bg-foreground/85" />
				<div className="grid grid-cols-4 gap-x-3.5 gap-y-5">
					<div className={other} />
					<div className={other} />
					<div className="relative">
						{/* biome-ignore lint/performance/noImgElement: a small local file, already cached as the app icon */}
						<img
							src="/icon-192.png?v=6"
							alt=""
							className={cn(
								'aspect-square w-full scale-135 drop-shadow-[0_6px_8px_rgb(0_0_0/0.22)]',
								'transition-[scale,opacity] delay-200 duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none starting:scale-0 starting:opacity-0',
							)}
						/>
					</div>
					<div className={other} />
					{['a', 'b', 'c', 'd'].map((id) => (
						<div key={id} className={other} />
					))}
				</div>
			</div>
		</div>
	);
}
