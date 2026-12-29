import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { formatMoney } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { Locale } from '@/shared/i18n/locale';
import { RowPicture, RowText } from './parts';

const DEBTS = [
	['groceries', 'tote', 'Emma', 1250],
	['pizza', 'pizza', 'Lea', 710],
	['power', 'bulb', 'Mika', 2100],
] as const;

/** Who owes what, each with its one tap. */
export function RemindersPreview() {
	const t = useTranslations('entry.preview.reminders');
	const locale = useLocale() as Locale;
	const [reminded, setReminded] = useState<readonly string[]>([]);
	return (
		<ul className="-mx-5 flex flex-col">
			{DEBTS.map(([id, thing, name, cents]) => {
				const sent = reminded.includes(name);
				return (
					<li
						key={id}
						className="@container flex min-w-0 flex-wrap items-center gap-x-3.5 gap-y-2 px-5 py-2"
					>
						<RowPicture thing={thing} />
						<RowText
							title={t('owes', { name, amount: formatMoney(cents, DEFAULT_CURRENCY, { locale }) })}
						>
							{t(id)}
						</RowText>
						<Button
							type="button"
							variant="secondary"
							aria-pressed={sent}
							aria-label={t(sent ? 'remindedLabel' : 'remindLabel', { name })}
							onClick={() =>
								setReminded((now) =>
									sent ? now.filter((person) => person !== name) : [...now, name],
								)
							}
							className="ml-auto aria-pressed:bg-brand aria-pressed:text-on-brand"
						>
							{sent && <CheckIcon data-icon="inline-start" aria-hidden />}
							{t(sent ? 'reminded' : 'remind')}
						</Button>
					</li>
				);
			})}
		</ul>
	);
}
