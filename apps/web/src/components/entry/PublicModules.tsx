import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import styles from './entry.module.css';
import { PIZZA_CENTS } from './preview/ExpensesPreview';
import { MODULES, PRIMARY_MODULE_SLUGS, type PrimaryModuleSlug } from './public-modules';

/** A thing on a band; the photo of the area travels to its page from here (StageMotion). */
function BandThing({
	thing,
	box,
	className,
	style,
}: {
	thing: Thing;
	box: number;
	className?: string;
	style?: CSSProperties;
}) {
	return (
		<span data-flies={thing} className={cn('absolute', className)} style={style}>
			<span className={cn('block', styles.arrives)}>
				<ThingPhoto thing={thing} box={box} className="thing-shadow" />
			</span>
		</span>
	);
}

/** Whose turn it is in the example. */
const CLEANER = 'Lea';

/** Whose turn it is, next to what has to be cleaned. */
function ChoresPicture() {
	const t = useTranslations('entry.preview.chores');
	return (
		<>
			<BandThing
				thing="spray"
				box={300}
				className="-right-4 -bottom-10 origin-bottom-right rotate-6 @max-[22rem]:-bottom-20"
			/>
			<span className="absolute bottom-6 left-5 flex max-w-[58%] items-center gap-3">
				<MemberAvatar name={CLEANER} size={52} />
				<span className="flex min-w-0 flex-col leading-tight">
					<b className="font-bold">{t('kitchen')}</b>
					<span className="font-medium">
						{CLEANER}, {t('today')}
					</span>
				</span>
			</span>
		</>
	);
}

/** Left, bottom, turn and size of what lies on the cloth. */
const TABLE: ReadonlyArray<
	readonly [Thing, left: string, bottom: string, turn: number, box: number]
> = [
	['oatmilk', '4%', '2.25rem', -7, 176],
	['bread', '64%', '4.25rem', 5, 140],
	['netbag', '26%', '-0.5rem', 3, 224],
	['bananas', '62%', '-1.25rem', 8, 158],
	['tomatoes', '4%', '-2rem', -6, 124],
];

/** The shopping on the checked cloth. */
function ShoppingPicture() {
	return (
		<>
			<span className="story-cloth dark:brightness-75" />
			{TABLE.map(([thing, left, bottom, turn, box]) => (
				<BandThing
					key={thing}
					thing={thing}
					box={box}
					style={{ left, bottom, rotate: `${turn}deg` }}
				/>
			))}
		</>
	);
}

/** What was paid, on its receipt. */
function ExpensesPicture() {
	const t = useTranslations('entry.preview.expenses');
	const locale = useLocale() as Locale;
	return (
		<>
			<BandThing thing="pizza" box={300} className="-right-14 -bottom-16 rotate-12" />
			<span className="story-receipt absolute bottom-5 left-5 flex w-[56%] -rotate-4 flex-col gap-2.5 px-5 py-6 text-[#17181a] dark:brightness-90">
				<span className="text-body leading-tight font-semibold">{t('pizza')}</span>
				<span className="border-t border-dashed border-[#17181a]/35 pt-2.5 text-[2.25rem] leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap">
					{formatEuroCents(PIZZA_CENTS, 'EUR', { locale })}
				</span>
				<span className="text-meta">{t('paid', { name: 'Mika' })}</span>
			</span>
		</>
	);
}

/** A question on its slip of paper. */
function PinboardPicture() {
	const t = useTranslations('entry.preview.pinboard');
	return (
		<>
			<BandThing thing="wateringcan" box={250} className="-right-12 -bottom-10 rotate-6" />
			<span
				// The lines of the paper let through what lies below.
				style={{ backgroundColor: '#fff8da' }}
				className="story-note absolute bottom-8 left-5 w-[60%] -rotate-3 px-5 pt-6 pb-5 text-lg font-bold text-[#17181a] shadow-float dark:brightness-90"
			>
				{t('plants')}
			</span>
		</>
	);
}

const PICTURES: Record<PrimaryModuleSlug, { height: string; picture: ReactNode }> = {
	chores: { height: 'min-h-72', picture: <ChoresPicture /> },
	shopping: { height: 'min-h-84', picture: <ShoppingPicture /> },
	expenses: { height: 'min-h-80', picture: <ExpensesPicture /> },
	pinboard: { height: 'min-h-70', picture: <PinboardPicture /> },
};

/** What the app can do, one picture per area across the whole width; each opens its example. */
export function PublicModules({ hrefFor }: { hrefFor: (slug: string) => string }) {
	const t = useTranslations('entry');
	return (
		<section aria-labelledby="inside-heading" className="-mx-5 flex flex-col gap-4">
			<div className="px-5">
				<SectionHead id="inside-heading">{t('hero.inside')}</SectionHead>
			</div>
			<ul className="flex flex-col">
				{PRIMARY_MODULE_SLUGS.map((slug) => (
					<li key={slug} className={cn('@container', MODULES[slug].ground)}>
						<Link
							href={hrefFor(slug)}
							className={cn(
								'group/area relative isolate flex flex-col gap-1.5 overflow-hidden bg-(--stage-top) px-5 pt-6 pb-6 outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset @max-[15rem]:min-h-0',
								PICTURES[slug].height,
							)}
						>
							<span className="text-[length:min(2.5rem,14cqw)] leading-none font-extrabold tracking-[-0.045em]">
								{t(`modules.${slug}.title`)}
							</span>
							<span className="max-w-[min(17.5rem,72%)] text-body font-medium text-pretty @max-[15rem]:max-w-full">
								{t(`modules.${slug}.description`)}
							</span>
							<span
								aria-hidden
								className="absolute inset-0 -z-1 transition-transform duration-300 ease-out @max-[15rem]:hidden motion-safe:group-active/area:scale-[1.03]"
							>
								{PICTURES[slug].picture}
							</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}
