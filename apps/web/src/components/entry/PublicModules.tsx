import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { LEAD_CARD, LEAD_TITLE, LEAD_WORDS, LeadPhoto } from '@/components/wg/lead-card';
import { SectionHead } from '@/components/wg/SectionHead';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { PRIMARY_MODULE_SLUGS, type PrimaryModuleSlug } from './public-modules';

const PICTURES: Record<PrimaryModuleSlug, Thing> = {
	chores: 'spray',
	shopping: 'netbag',
	expenses: 'pizza',
	pinboard: 'plant',
};

/** What the app can do, one card per area; each opens its example. */
export function PublicModules({ hrefFor }: { hrefFor: (slug: string) => string }) {
	const t = useTranslations('entry');
	return (
		<section aria-labelledby="inside-heading" className="flex flex-col gap-3">
			<SectionHead id="inside-heading">{t('hero.inside')}</SectionHead>
			<ul className="flex flex-col gap-2">
				{PRIMARY_MODULE_SLUGS.map((slug) => (
					<li key={slug}>
						<Link
							href={hrefFor(slug)}
							className={cn(
								LEAD_CARD,
								'justify-center gap-1 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]',
							)}
						>
							<span className={cn(LEAD_TITLE, LEAD_WORDS)}>{t(`modules.${slug}.title`)}</span>
							<span className={cn(LEAD_WORDS, 'text-meta text-pretty text-muted-foreground')}>
								{t(`modules.${slug}.description`)}
							</span>
							<LeadPhoto thing={PICTURES[slug]} />
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
