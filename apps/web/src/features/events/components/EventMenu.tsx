import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CalendarOffIcon, CalendarPlusIcon, MoreIcon, TrashIcon } from '@/components/ui/icons';
import type { EventDeletion } from '@/features/events/components/EventDeleteDialog';

/** What else can be done with an event besides changing it. */
export function EventMenu({
	deletions,
	onDelete,
	onExport,
	disabled,
}: {
	deletions: readonly EventDeletion[];
	onDelete: (kind: EventDeletion) => void;
	onExport: (() => void) | null;
	disabled: boolean;
}) {
	const t = useTranslations('events.edit');
	const labels = {
		single: t('deleteEvent'),
		series: t('deleteSeries'),
		occurrence: t('deleteOccurrence'),
	};
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<Button variant="secondary" size="icon" aria-label={t('menu')} disabled={disabled} />
				}
			>
				<MoreIcon aria-hidden />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-auto max-w-[min(20rem,calc(100vw-2rem))]">
				{onExport && (
					<DropdownMenuItem onClick={onExport}>
						<CalendarPlusIcon aria-hidden />
						{t('addToCalendar')}
					</DropdownMenuItem>
				)}
				{deletions.map((kind) => (
					<DropdownMenuItem key={kind} variant="destructive" onClick={() => onDelete(kind)}>
						{kind === 'occurrence' ? <CalendarOffIcon aria-hidden /> : <TrashIcon aria-hidden />}
						{labels[kind]}
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
