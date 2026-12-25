import { useLocale, useTranslations } from 'next-intl';
import { Empty } from '@/components/ui/empty';
import { PlusIcon } from '@/components/ui/icons';
import { ThingTile } from '@/components/ui/thing';
import { QuietCard } from '@/components/wg/QuietCard';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { RowButton } from '@/components/wg/settings/rows';
import { capitalised, formatChoreCadence } from '@/features/chores/components/chore-cadence';
import { QUICK_CHORE_TEMPLATES } from '@/features/chores/components/constants';
import type { ChoreSuggestion } from '@/features/chores/hooks/use-chore-create';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { choreThing } from '@/shared/things';

/** Top of a plan without chores. */
export function EmptyStage() {
	const t = useTranslations('chores.empty');
	return (
		<QuietCard thing="gloves" title={t('title')}>
			{t('body')}
		</QuietCard>
	);
}

/** Typical chores to start with; each opens the form with title and rhythm filled in. */
export function ChoreListEmpty({
	onQuickChore,
}: {
	onQuickChore: (template: ChoreSuggestion) => void;
}) {
	const locale = useLocale() as Locale;
	const t = useTranslations('chores.empty');
	const render = useMessage();
	return (
		<Empty className="items-stretch justify-start gap-3 p-0 text-left">
			<h2>{t('suggestions')}</h2>
			<ul className="flex flex-col">
				{QUICK_CHORE_TEMPLATES.map((template) => {
					const title = render(template.title);
					return (
						<li key={template.title.key}>
							<RowButton
								onClick={() =>
									onQuickChore({
										title,
										intervalDays: template.intervalDays,
										recurrenceType: template.recurrenceType,
									})
								}
								lead={<ThingTile thing={choreThing(title, locale)} size={48} />}
								label={title}
								detail={capitalised(
									render(formatChoreCadence(template.intervalDays, template.recurrenceType)),
								)}
							>
								<PlusIcon className="ml-auto size-6 shrink-0" aria-hidden />
							</RowButton>
						</li>
					);
				})}
			</ul>
			<SoloInviteRow centered />
		</Empty>
	);
}
