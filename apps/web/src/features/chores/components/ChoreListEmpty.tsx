import { useTranslations } from 'next-intl';
import { Empty } from '@/components/ui/empty';
import { PlusIcon } from '@/components/ui/icons';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { Stage } from '@/components/wg/Stage';
import { capitalised, formatChoreCadence } from '@/features/chores/components/chore-cadence';
import { QUICK_CHORE_TEMPLATES } from '@/features/chores/components/constants';
import type { ChoreSuggestion } from '@/features/chores/hooks/use-chore-create';
import { useMessage } from '@/shared/i18n/message';
import { choreThing } from '@/shared/things';

/** Stage of a plan without chores. */
export function EmptyStage() {
	const t = useTranslations('chores.empty');
	return (
		<Stage ground="green" className="min-h-52 pt-3">
			<div className="flex w-[54%] flex-col gap-2">
				<p className="text-[min(2.5rem,11vw)] leading-none font-extrabold tracking-[-0.04em] text-balance">
					{t('title')}
				</p>
				<p className="text-body font-medium text-pretty">{t('body')}</p>
			</div>
			<ThingPhoto thing="gloves" box={184} className="stage-photo absolute right-0 bottom-0" />
		</Stage>
	);
}

/** Typical chores to start with; each opens the form with title and rhythm filled in. */
export function ChoreListEmpty({
	onQuickChore,
}: {
	onQuickChore: (template: ChoreSuggestion) => void;
}) {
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
							<button
								type="button"
								onClick={() =>
									onQuickChore({
										title,
										intervalDays: template.intervalDays,
										recurrenceType: template.recurrenceType,
									})
								}
								className="flex min-h-19 w-full min-w-0 items-center gap-3.5 rounded-xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
							>
								<ThingTile thing={choreThing(title)} size={60} tinted />
								<span className="flex min-w-0 flex-1 flex-col gap-1">
									<span className="text-body font-semibold [overflow-wrap:break-word]">
										{title}
									</span>
									<span className="text-meta text-muted-foreground">
										{capitalised(
											render(formatChoreCadence(template.intervalDays, template.recurrenceType)),
										)}
									</span>
								</span>
								<PlusIcon className="mr-2 size-6 shrink-0" aria-hidden />
							</button>
						</li>
					);
				})}
			</ul>
			<SoloInviteRow centered />
		</Empty>
	);
}
