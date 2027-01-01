import { useLocale, useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Empty } from '@/components/ui/empty';
import { CheckIcon, PlusIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingTile } from '@/components/ui/thing';
import { Fold } from '@/components/wg/Fold';
import { QuietCard } from '@/components/wg/QuietCard';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { RowButton } from '@/components/wg/settings/rows';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { capitalised, formatChoreCadence } from '@/features/chores/components/chore-cadence';
import type { ChoreStarter } from '@/features/chores/hooks/use-chore-starter';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { choreThing } from '@/shared/things';

/** The most usual ones; the others are one tap away. */
const FIRST_ROWS = 5;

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
	const locale = useLocale() as Locale;
	const t = useTranslations('chores.empty');
	const render = useMessage();
	const rest = starter.open.slice(FIRST_ROWS);
	const suggestion = (template: (typeof starter.open)[number]) => {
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
					lead={<ThingTile thing={choreThing(title, locale)} size={40} />}
					label={title}
					detail={capitalised(
						render(formatChoreCadence(template.intervalDays, template.recurrenceType)),
					)}
				>
					{/* A plus: an empty circle ticks a chore off elsewhere. */}
					{ticked ? (
						<span
							aria-hidden
							className="ml-auto flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand"
						>
							<CheckIcon strokeWidth={3} className="size-3.5" />
						</span>
					) : (
						<PlusIcon className="ml-auto size-6 shrink-0" aria-hidden />
					)}
				</RowButton>
			</li>
		);
	};
	return (
		<Empty className="items-stretch justify-start gap-3 p-0 text-left">
			<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
				<h2>{t('suggestions')}</h2>
				<Button type="button" variant="secondary" className="px-4 text-meta" onClick={onOwn}>
					<PlusIcon className="size-5" aria-hidden />
					{t('own')}
				</Button>
			</div>
			<ul className="flex flex-col">{starter.open.slice(0, FIRST_ROWS).map(suggestion)}</ul>
			{rest.length > 0 && (
				<Fold title={t('more')} aside={rest.length}>
					<ul className="flex flex-col">{rest.map(suggestion)}</ul>
				</Fold>
			)}
			<SoloInviteRow centered />
		</Empty>
	);
}

/** In thumb reach while something is ticked: the list is longer than the screen. */
export function StarterBar({ starter }: { starter: ChoreStarter }) {
	const t = useTranslations('chores.empty');
	return (
		<ThumbAction bar>
			<div className="flex flex-col gap-2">
				{starter.error && (
					<div className="rounded-xl bg-background shadow-float">
						<Alert variant="destructive">
							<AlertDescription>{starter.error}</AlertDescription>
						</Alert>
					</div>
				)}
				<Button
					type="button"
					size="lg"
					className="w-full"
					disabled={starter.busy}
					focusableWhenDisabled
					aria-busy={starter.busy}
					onClick={() => void starter.submit()}
				>
					{starter.busy && <Spinner data-icon="inline-start" aria-hidden />}
					{t('add', { count: starter.count })}
				</Button>
			</div>
		</ThumbAction>
	);
}
