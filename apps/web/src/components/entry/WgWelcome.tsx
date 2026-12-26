import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { SignUpPrompt } from '@/components/auth/SignUpPrompt';
import { buttonVariants } from '@/components/ui/button';
import { invitePath } from '@/core/utils/invite-token';
import { cn } from '@/shared/lib/cn';

/**
 * The one main action of the public pages. Account first: a signed-out visitor registers, then
 * creates or joins a WG from /login. Only an invitation keeps its intent through sign-in, so the
 * link is not lost; the WG name is only shown once signed in.
 */
export function WgWelcome({
	inviteToken,
	guest,
	again = false,
}: {
	inviteToken: string;
	guest: boolean;
	/** Below what the app can do only the button is repeated. */
	again?: boolean;
}) {
	const t = useTranslations('entry.welcome');
	const action = inviteToken
		? { href: invitePath(inviteToken), label: t('acceptInvite') }
		: guest
			? { href: '/signup', label: t('createAccount') }
			: { href: '/login?action=create', label: t('createFlat') };
	const button = (
		<Link
			href={action.href}
			className={cn(buttonVariants({ variant: 'plate', size: 'lg' }), 'w-full')}
		>
			{action.label}
		</Link>
	);
	if (again) return button;
	return (
		<div className="flex flex-col gap-3">
			{inviteToken && <p className="text-body">{t('invited')}</p>}
			{button}
			{guest && !inviteToken && (
				<p className="px-4 text-center text-meta text-balance text-muted-foreground">
					{t('afterAccount')}
				</p>
			)}
			{guest && inviteToken && (
				<SignUpPrompt intentQuery={`next=${encodeURIComponent(invitePath(inviteToken))}`} />
			)}
		</div>
	);
}
