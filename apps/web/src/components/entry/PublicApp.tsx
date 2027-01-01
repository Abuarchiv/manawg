'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, Suspense, useEffect } from 'react';
import { AppBottomNav } from '@/components/app/AppBottomNav';
import { ErrorBox } from '@/components/app/ErrorBox';
import { HOME_NAV_LABEL, HOME_RELATED, WG_SECTIONS } from '@/components/app/navigation';
import { RouteFocusOnNavigate } from '@/components/app/RouteFocusOnNavigate';
import { EntryHero } from '@/components/entry/EntryHero';
import { EntryNotices } from '@/components/entry/EntryNotices';
import { EntryStage, Headline, STAGE_COLUMN } from '@/components/entry/EntryStage';
import { FlatList } from '@/components/entry/FlatList';
import { LegalLinks } from '@/components/entry/LegalLinks';
import { PublicModulePreview } from '@/components/entry/PublicModulePreview';
import { PublicModules } from '@/components/entry/PublicModules';
import {
	isPublicModuleSlug,
	MODULES,
	type PublicModuleSlug,
	RELATED_MODULES,
} from '@/components/entry/public-modules';
import { RetryNotice } from '@/components/entry/RetryNotice';
import { SignOutActions } from '@/components/entry/SignOutActions';
import { useMemberships } from '@/components/entry/use-memberships';
import { WgWelcome } from '@/components/entry/WgWelcome';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { NavItem } from '@/components/wg/NavItem';
import { StageSheet } from '@/components/wg/Stage';
import { getLocalAccount } from '@/core/auth/local-account';
import { invitePath, isInviteToken } from '@/core/utils/invite-token';
import { cn } from '@/shared/lib/cn';

/** Room the sheet of the start page gets before scrolling, for the main action and what goes with it. */
const startStage = (room: string): CSSProperties => ({
	minHeight: `calc(100svh - ${room} - var(--install-prompt-space, 0px))`,
});

const canOpenOfflinePage = (): boolean =>
	!navigator.onLine && Boolean(navigator.serviceWorker?.controller && getLocalAccount());

export function PublicApp({ activeModule }: { activeModule?: string }) {
	const module = activeModule && isPublicModuleSlug(activeModule) ? activeModule : null;
	return (
		<Suspense fallback={<EntryLoading />}>
			<PublicAppContent module={module} />
		</Suspense>
	);
}

/** Green stage and empty sheet: what every page behind it starts with, so nothing flashes. */
function EntryLoading() {
	const t = useTranslations('entry');
	return (
		<main
			id="main"
			tabIndex={-1}
			aria-busy="true"
			className={cn('min-h-svh bg-background', STAGE_COLUMN)}
		>
			<EntryStage home={{ href: '/', label: t('frame.home') }}>{null}</EntryStage>
			<StageSheet className="min-h-42">
				<output aria-live="polite" aria-label={t('public.checking')}>
					<Skeleton className="h-12 w-full rounded-full" />
				</output>
			</StageSheet>
		</main>
	);
}

function PublicAppContent({ module }: { module: PublicModuleSlug | null }) {
	const t = useTranslations('entry');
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

	// After leaving or deleting a flat the notice stays readable instead of jumping into the other one,
	// which is listed below it.
	const showsExitNotice = searchParams.get('left') === '1' || searchParams.get('deleted') === '1';
	const multi =
		membershipState === 'member-list' &&
		(memberships.length > 1 || showsExitNotice) &&
		!inviteToken;
	const enterHref =
		singleWg && !module && !inviteToken && !showsExitNotice
			? `/wg/${encodeURIComponent(singleWg.code)}`
			: null;
	useEffect(() => {
		if (enterHref) router.replace(enterHref);
	}, [enterHref, router]);
	// The app was started without reception: the offline page shows what this device still knows. Only
	// the worker can answer that page then, and only for an account this device has seen.
	const startedOffline =
		membershipState === 'error' && !module && !inviteToken && canOpenOfflinePage();
	useEffect(() => {
		if (startedOffline) window.location.replace('/offline');
	}, [startedOffline]);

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

	if (!module && (checkingSession || enterHref || startedOffline)) return <EntryLoading />;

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
						<Skeleton className="h-12 w-full rounded-full" />
					</output>
				) : (
					<WgWelcome inviteToken={inviteToken} guest={guest} />
				))}
		</>
	);

	if (module) {
		const title = t(`modules.${module}.title`);
		const related = RELATED_MODULES[module] ?? [];
		return (
			<PublicFrame
				nav={
					<AppBottomNav label={t('public.nav')}>
						<NavItem
							href={publicHref('/')}
							label={HOME_NAV_LABEL}
							iconKey="home"
							activePrefixes={HOME_RELATED.map(discoveryHref)}
						/>
						{WG_SECTIONS.map((item) => (
							<NavItem
								key={item.label}
								href={discoveryHref(item.slug)}
								label={'tab' in item ? item.tab : item.label}
								iconKey={item.iconKey}
								activePrefixes={item.related.map(discoveryHref)}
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
					<PublicModulePreview key={module} slug={module} />
					{related.length > 0 && (
						<nav aria-label={t('public.more')} className="flex flex-wrap gap-2">
							{related.map((slug) => (
								<Link
									key={slug}
									href={discoveryHref(slug)}
									className={buttonVariants({ variant: 'secondary' })}
								>
									{t(`modules.${slug}.title`)}
								</Link>
							))}
						</nav>
					)}
					{account}
					<LegalLinks />
				</StageSheet>
			</PublicFrame>
		);
	}

	if (multi) {
		const flatsTitle = t(singleWg ? 'start.titleChoose' : 'membership.title');
		return (
			<PublicFrame>
				<div className={cn(STAGE_COLUMN, 'flex-1')}>
					<EntryStage {...stageProps} photo="house">
						<EntryNotices search={searchParams} />
						<Headline id="flats-heading" size={flatsTitle}>
							{flatsTitle}
						</Headline>
					</EntryStage>
				</div>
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
	children,
}: {
	nav?: ReactNode;
	/** Classes that colour the stage. */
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
			className="flex min-h-svh flex-col bg-background"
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
				className="flex w-full min-w-0 flex-1 flex-col focus:outline-none"
			>
				{children}
			</main>
			{nav}
		</div>
	);
}
