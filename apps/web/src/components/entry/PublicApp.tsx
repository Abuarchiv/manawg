'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, Suspense, useEffect } from 'react';
import { AppBottomNav } from '@/components/app/AppBottomNav';
import { ErrorBox } from '@/components/app/ErrorBox';
import { HOME_NAV_LABEL, WG_SECTIONS } from '@/components/app/navigation';
import { RouteFocusOnNavigate } from '@/components/app/RouteFocusOnNavigate';
import { EntryHero } from '@/components/entry/EntryHero';
import { EntryNotices } from '@/components/entry/EntryNotices';
import { ENTRY_PAGE, EntryStage, Headline, STAGE_COLUMN } from '@/components/entry/EntryStage';
import { FlatList } from '@/components/entry/FlatList';
import { LegalLinks } from '@/components/entry/LegalLinks';
import { PublicModulePreview } from '@/components/entry/PublicModulePreview';
import { PublicModules } from '@/components/entry/PublicModules';
import {
	isPublicModuleSlug,
	MODULES,
	type PublicModuleSlug,
} from '@/components/entry/public-modules';
import { RetryNotice } from '@/components/entry/RetryNotice';
import { SignOutActions } from '@/components/entry/SignOutActions';
import { useMemberships } from '@/components/entry/use-memberships';
import { WgWelcome } from '@/components/entry/WgWelcome';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NavItem } from '@/components/wg/NavItem';
import { StageSheet } from '@/components/wg/Stage';
import { SubNav } from '@/components/wg/SubNav';
import { invitePath, isInviteToken } from '@/core/utils/invite-token';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** Room the sheet of the start page gets before scrolling, for the main action and what goes with it. */
const startStage = (room: string): CSSProperties => ({
	minHeight: `calc(100svh - ${room} - var(--install-prompt-space, 0px))`,
});

export function PublicApp({ activeModule }: { activeModule?: string }) {
	const module = activeModule && isPublicModuleSlug(activeModule) ? activeModule : null;
	return (
		<Suspense fallback={<EntryLoading />}>
			<PublicAppContent module={module} />
		</Suspense>
	);
}

/** Yellow stage and empty sheet: what every page behind it starts with, so nothing flashes. */
function EntryLoading() {
	const t = useTranslations('entry');
	return (
		<main
			id="main"
			tabIndex={-1}
			aria-busy="true"
			className={cn('min-h-svh bg-background', ENTRY_PAGE, STAGE_COLUMN)}
		>
			<EntryStage home={{ href: '/', label: t('frame.home') }}>{null}</EntryStage>
			<StageSheet className="min-h-42">
				<output aria-live="polite" aria-label={t('public.checking')}>
					<Skeleton className="h-13 w-full rounded-full" />
				</output>
			</StageSheet>
		</main>
	);
}

function PublicAppContent({ module }: { module: PublicModuleSlug | null }) {
	const t = useTranslations('entry');
	const message = useMessage();
	const router = useRouter();
	const searchParams = useSearchParams();
	const {
		memberships,
		state: membershipState,
		retried,
		checkingSession,
		guest,
		retry,
		signedOut,
	} = useMemberships();
	const rawInvite = (searchParams.get('invite') ?? '').trim();
	const inviteToken = isInviteToken(rawInvite) ? rawInvite : '';
	const badInvite = rawInvite !== '' && inviteToken === '';
	const publicHref = (path: string): string =>
		inviteToken ? `${path}?invite=${encodeURIComponent(inviteToken)}` : path;
	const discoveryHref = (slug: string) => publicHref(`/discover/${slug}`);
	const singleWg =
		membershipState === 'member-list' && memberships.length === 1 ? memberships[0] : null;
	const multi = membershipState === 'member-list' && memberships.length > 1 && !inviteToken;
	const accountAction =
		membershipState === 'member-list'
			? {
					href: singleWg ? `/wg/${encodeURIComponent(singleWg.code)}` : '/',
					label: singleWg ? t('membership.open') : t('membership.title'),
				}
			: membershipState === 'authenticated-empty'
				? inviteToken
					? { href: invitePath(inviteToken), label: t('welcome.acceptInvite') }
					: { href: '/login?action=create', label: t('welcome.createFlat') }
				: { href: publicHref('/login'), label: t('public.signIn') };

	// After leaving or deleting a WG the notice stays readable instead of jumping into the other WG.
	const showsExitNotice = searchParams.get('left') === '1' || searchParams.get('deleted') === '1';
	const enterHref =
		singleWg && !module && !inviteToken && !showsExitNotice
			? `/wg/${encodeURIComponent(singleWg.code)}`
			: null;
	useEffect(() => {
		if (enterHref) router.replace(enterHref);
	}, [enterHref, router]);

	// On the home the list of WGs is already on the sheet, and the main action below already offers
	// the same to signed-in users without a WG.
	const hideAccountLink = (multi && !module) || membershipState === 'authenticated-empty';
	const stageProps = {
		home: { href: publicHref('/'), label: t('frame.home') },
		action: checkingSession ? (
			<Skeleton className="h-10 w-24 rounded-full bg-foreground/10" aria-hidden />
		) : hideAccountLink ? null : (
			<Link
				href={accountAction.href}
				className={cn(buttonVariants({ variant: 'ghost' }), 'glass px-4.5')}
			>
				{accountAction.label}
			</Link>
		),
	};

	if (!module && (checkingSession || enterHref)) return <EntryLoading />;

	const loadFailed = membershipState === 'error' || (retried && membershipState === 'loading');
	const offersStart = Boolean(inviteToken) || !(loadFailed || membershipState === 'member-list');
	const account = (
		<>
			{loadFailed && (
				<RetryNotice
					message={t('public.loadFailed')}
					loading={retried}
					onRetry={retry}
					main={!inviteToken}
				/>
			)}
			{badInvite && <ErrorBox>{t('errors.badInvite')}</ErrorBox>}
			{offersStart &&
				(checkingSession ? (
					<output aria-live="polite" aria-label={t('public.checking')} className="block">
						<Skeleton className="h-13 w-full rounded-full" />
					</output>
				) : (
					<WgWelcome inviteToken={inviteToken} guest={guest} />
				))}
		</>
	);

	if (module) {
		const section = WG_SECTIONS.find(
			(item) =>
				item.pages.some((page) => page.slug === module) ||
				item.related.some((slug) => slug === module),
		);
		const title = t(`modules.${module}.title`);
		return (
			<PublicFrame
				ground={MODULES[module].ground}
				nav={
					<AppBottomNav label={t('public.nav')}>
						<NavItem
							href={publicHref('/')}
							label={HOME_NAV_LABEL}
							iconKey="home"
							activePrefixes={[discoveryHref('activity')]}
						/>
						{WG_SECTIONS.map((item) => (
							<NavItem
								key={item.label}
								href={discoveryHref(item.pages[0].slug)}
								label={item.label}
								iconKey={item.iconKey}
								activePrefixes={[...item.pages.map((page) => page.slug), ...item.related].map(
									discoveryHref,
								)}
							/>
						))}
					</AppBottomNav>
				}
			>
				<EntryStage {...stageProps} photo={MODULES[module].photo}>
					<Headline size={title}>{title}</Headline>
					<p className="text-body font-medium text-pretty">{t(`modules.${module}.description`)}</p>
				</EntryStage>
				<StageSheet className="gap-6">
					{section && (
						<SubNav
							label={t('public.discover', { section: message({ key: section.label }) })}
							items={section.pages.map((page) => ({
								href: discoveryHref(page.slug),
								label: page.label,
								icon: page.icon,
							}))}
						/>
					)}
					<PublicModulePreview key={module} slug={module} />
					{account}
					<LegalLinks />
				</StageSheet>
			</PublicFrame>
		);
	}

	if (multi) {
		return (
			<PublicFrame>
				<EntryStage {...stageProps} photo="plates">
					<EntryNotices search={searchParams} />
					<Headline id="flats-heading" size={t('membership.title')}>
						{t('membership.title')}
					</Headline>
				</EntryStage>
				<StageSheet className="gap-6">
					<FlatList flats={memberships} labelledBy="flats-heading" />
					{account}
					<LegalLinks className="mt-auto" />
				</StageSheet>
			</PublicFrame>
		);
	}

	return (
		<PublicFrame>
			<div
				className={STAGE_COLUMN}
				style={startStage(inviteToken || badInvite || loadFailed ? '15rem' : '10.5rem')}
			>
				<EntryStage {...stageProps} tall>
					<EntryNotices search={searchParams} />
					<EntryHero />
				</EntryStage>
			</div>
			<StageSheet>
				<div className="flex flex-col gap-4">{account}</div>
				<PublicModules hrefFor={discoveryHref} />
				{offersStart && <WgWelcome inviteToken={inviteToken} guest={guest} again />}
				{membershipState === 'authenticated-empty' && <SignOutActions onSignedOut={signedOut} />}
				<LegalLinks />
			</StageSheet>
		</PublicFrame>
	);
}

function PublicFrame({
	nav,
	ground,
	children,
}: {
	nav?: ReactNode;
	/** Classes that colour the stage. */
	ground?: string | undefined;
	children: ReactNode;
}) {
	const hasNav = Boolean(nav);
	// Without a tab bar the install prompt and toasts sit at the bottom of the screen.
	useEffect(() => {
		if (hasNav) return;
		const { style } = document.documentElement;
		style.setProperty('--app-nav-height', 'env(safe-area-inset-bottom, 0px)');
		return () => {
			style.removeProperty('--app-nav-height');
		};
	}, [hasNav]);
	return (
		<div
			className={cn('flex min-h-svh flex-col bg-background', ground)}
			style={{
				paddingBottom: nav
					? 'calc(var(--app-nav-height, 5rem) + 0.5rem)'
					: 'env(safe-area-inset-bottom, 0px)',
			}}
		>
			<RouteFocusOnNavigate />
			<main
				id="main"
				tabIndex={-1}
				className={cn('flex w-full min-w-0 flex-1 flex-col focus:outline-none', ENTRY_PAGE)}
			>
				{children}
			</main>
			{nav}
		</div>
	);
}
