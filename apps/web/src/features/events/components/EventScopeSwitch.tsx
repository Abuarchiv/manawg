import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { FORCED_SELECTED } from '@/features/events/components/selected';
import { cn } from '@/shared/lib/cn';

export type EventScope = 'series' | 'occurrence';

/** For an event that repeats: does a change apply to the whole series or only to the opened date? */
export function EventScopeSwitch({
	scope,
	dateLabel,
	disabled,
	onChange,
}: {
	scope: EventScope;
	dateLabel: string;
	disabled: boolean;
	onChange: (scope: EventScope) => void;
}) {
	const t = useTranslations('events.edit');
	const choices = [
		['occurrence', t('scopeOccurrence', { date: dateLabel })],
		['series', t('scopeSeries')],
	] as const;
	return (
		<fieldset disabled={disabled} className="mb-5 min-w-0">
			<legend className="mb-2 text-meta text-muted-foreground">{t('scopeLegend')}</legend>
			<div className="flex flex-wrap gap-1 rounded-3xl bg-secondary p-1">
				{choices.map(([value, label]) => (
					<Button
						key={value}
						type="button"
						variant="ghost"
						aria-pressed={scope === value}
						className={cn(
							'min-w-fit flex-1',
							scope === value
								? [
										'bg-background shadow-(--segment-shadow) hover:bg-background dark:bg-foreground/15',
										FORCED_SELECTED,
									]
								: 'text-muted-foreground',
						)}
						onClick={() => onChange(value)}
					>
						{label}
					</Button>
				))}
			</div>
		</fieldset>
	);
}
