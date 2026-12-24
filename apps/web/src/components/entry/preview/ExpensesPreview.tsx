import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { PersonPanel } from '@/components/wg/lead-card';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

const PIZZA_CENTS = 2840;
const PEOPLE = ['Mika', 'Lea', 'Emma', 'Ben'] as const;

/** One receipt, split among whoever is tapped; every cent finds its person. */
export function ExpensesPreview() {
	const t = useTranslations('entry.preview.expenses');
	const locale = useLocale() as Locale;
	const [sharing, setSharing] = useState<readonly string[]>(PEOPLE);
	const money = (cents: number) => formatEuroCents(cents, 'EUR', { locale });
	const shareOf = (index: number) =>
		Math.floor(PIZZA_CENTS / sharing.length) + (index < PIZZA_CENTS % sharing.length ? 1 : 0);
	const toggle = (name: string) =>
		setSharing((now) => {
			const next = PEOPLE.filter((person) => (person === name) !== now.includes(person));
			return next.length > 0 ? next : now;
		});
	return (
		<div className="@container flex w-full flex-col gap-4">
			<PersonPanel name="Mika" className="flex flex-col gap-1 py-5">
				<h3 className="text-lg font-bold">{t('pizza')}</h3>
				<span className="text-[length:min(3rem,17cqw)] leading-none font-cut">
					{money(PIZZA_CENTS)}
				</span>
				<span className="text-body">{t('paid', { name: 'Mika' })}</span>
			</PersonPanel>
			<fieldset className="flex flex-col gap-2 pt-2">
				<legend className="sr-only">{t('who')}</legend>
				<span aria-hidden className="text-meta font-medium">
					{t('who')}
				</span>
				<div className="flex flex-wrap gap-2">
					{PEOPLE.map((name) => {
						const on = sharing.includes(name);
						return (
							<button
								key={name}
								type="button"
								aria-pressed={on}
								onClick={() => toggle(name)}
								className={cn(
									'flex min-h-11 items-center gap-2 rounded-full py-1 pr-3.5 pl-1 text-sm font-semibold outline-none transition-[background-color,opacity,scale] duration-150 focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-95',
									on ? 'bg-yellow text-on-yellow' : 'bg-secondary text-muted-foreground',
								)}
							>
								<MemberAvatar name={name} size={32} />
								{name}
							</button>
						);
					})}
				</div>
			</fieldset>
			<ul aria-live="polite" className="flex flex-col gap-1.5 text-body">
				{sharing.map((name, index) => (
					<li key={name} className="flex flex-wrap justify-between gap-x-3">
						<span>{name === 'Mika' ? t('own', { name }) : t('owes', { name, to: 'Mika' })}</span>
						<b
							key={sharing.length}
							className="font-bold motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-200"
						>
							{money(shareOf(index))}
						</b>
					</li>
				))}
			</ul>
		</div>
	);
}
