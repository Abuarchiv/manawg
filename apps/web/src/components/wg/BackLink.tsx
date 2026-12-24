import { useTranslations } from 'next-intl';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { PageLink } from '@/components/wg/PageLink';

interface BackLinkProps {
	href: string;
	/** Target in plain words, e.g. "expenses"; becomes "Back to expenses". */
	label: string;
}

/**
 * Back link from a subpage to its module page. Subpages are not in the main
 * navigation, so this is the only way back and must appear on every one of them.
 */
export function BackLink({ href, label }: BackLinkProps) {
	const t = useTranslations('shell.backLink');
	return (
		<PageLink
			href={href}
			aria-label={t('label', { label })}
			className="glass flex size-[44px] shrink-0 items-center justify-center rounded-full"
		>
			<ChevronLeftIcon aria-hidden className="size-[min(1.5rem,30px)]" />
			<span className="sr-only">{t('label', { label })}</span>
		</PageLink>
	);
}
