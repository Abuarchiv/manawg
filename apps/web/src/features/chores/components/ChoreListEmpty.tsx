import { useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Empty } from '@/components/ui/empty';
import { CheckIcon, PlusIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingTile } from '@/components/ui/thing';
import { QuietCard } from '@/components/wg/QuietCard';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { RowButton, RowIcon } from '@/components/wg/settings/rows';
import { capitalised, formatChoreCadence } from '@/features/chores/components/chore-cadence';
import type { ChoreStarter } from '@/features/chores/hooks/use-chore-starter';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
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

/** Usual chores to tick and create in one go; the own one opens the form. */
export function ChoreListEmpty({ starter, onOwn }: { starter: ChoreStarter; onOwn: () => void }) {
	const t = useTranslations('chores.empty');
	const render = useMessage();
	return (
		<Empty className="items-stretch justify-start gap-3 p-0 text-left">
			<h2>{t('suggestions')}</h2>
			<ul className="flex flex-col">
				<li>
					<RowButton
						onClick={onOwn}
						lead={
							<RowIcon>
								<PlusIcon />
							</RowIcon>
						}
						label={t('own')}
					/>
				</li>
				{starter.open.map((template) => {
					const { key } = template.title;
					const title = render(template.title);
					const ticked = starter.ticked.has(key);
					return (
						<li key={key}>
							<RowButton
								role="checkbox"
								aria-checked={ticked}
								disabled={starter.busy}
								onClick={() => starter.toggle(key)}
								lead={<ThingTile thing={choreThing(title)} size={48} />}
								label={title}
								detail={capitalised(
									render(formatChoreCadence(template.intervalDays, template.recurrenceType)),
								)}
							>
								<span
									aria-hidden
									className={cn(
										'ml-auto flex size-6 shrink-0 items-center justify-center rounded-full',
										ticked ? 'bg-brand text-on-brand' : 'border-2 border-muted-foreground/50',
									)}
								>
									{ticked && <CheckIcon strokeWidth={3} className="size-3.5" />}
								</span>
							</RowButton>
						</li>
					);
				})}
			</ul>
			{starter.error && (
				<Alert variant="destructive">
					<AlertDescription>{starter.error}</AlertDescription>
				</Alert>
			)}
			<Button
				type="button"
				size="lg"
				disabled={starter.busy || starter.count === 0}
				onClick={() => void starter.submit()}
			>
				{starter.busy && <Spinner data-icon="inline-start" aria-hidden />}
				{t('add', { count: starter.count })}
			</Button>
			<SoloInviteRow centered />
		</Empty>
	);
}
