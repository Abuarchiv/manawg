import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { CheckIcon } from '@/components/ui/icons';
import { PersonPanel } from '@/components/wg/lead-card';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatMoney } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';

const PIZZA_CENTS = 2840;
const PEOPLE = ['Mika', 'Lea', 'Emma', 'Ben'] as const;

/** One receipt, split among whoever is tapped; every cent finds its person. */
export function ExpensesPreview() {
	const t = useTranslations('entry.preview.expenses');
	const locale = useLocale() as Locale;
	const [sharing, setSharing] = useState<readonly string[]>(PEOPLE);
	const money = (cents: number) => formatMoney(cents, DEFAULT_CURRENCY, { locale });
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
				<div className="grid grid-cols-4 gap-2 @max-[15rem]:grid-cols-2">
					{PEOPLE.map((name) => {
						const on = sharing.includes(name);
						return (
							<button
								key={name}
								type="button"
								tabIndex={0}
								aria-pressed={on}
								onClick={() => toggle(name)}
								className="flex min-w-0 flex-col items-center gap-1 rounded-xl py-1 text-meta outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-95"
							>
								<span className="relative">
									<MemberAvatar
										name={name}
										size={56}
										className={cn(
											'transition-[opacity,filter,scale] duration-200',
											!on && 'scale-80 opacity-45 grayscale',
										)}
									/>
									<CheckIcon
										aria-hidden
										strokeWidth={3}
										className={cn(
											'absolute -right-2 -bottom-1 size-[22px] rounded-full bg-brand p-1 text-on-brand ring-2 ring-background transition-[scale] duration-200',
											!on && 'scale-0',
										)}
									/>
								</span>
								<span className="font-medium">{name}</span>
								<b className="min-h-5 font-bold">{on && money(shareOf(sharing.indexOf(name)))}</b>
							</button>
						);
					})}
				</div>
			</fieldset>
		</div>
	);
}
