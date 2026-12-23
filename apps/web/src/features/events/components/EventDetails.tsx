import { AlignLeft, type LucideIcon, MapPin, Repeat } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DrawerDescription, DrawerFooter } from '@/components/ui/drawer';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { useDayText } from '@/core/hooks/use-day-text';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import {
	EventStage,
	SHEET_BODY,
	SHEET_FOOTER,
	SHEET_SCROLL,
	titleSize,
} from '@/features/events/components/EventStage';
import { recurrenceLabel } from '@/features/events/components/recurrence-label';
import { useEventTimes } from '@/features/events/components/use-day-text';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { useMessage } from '@/shared/i18n/message';

function Fact({
	icon: Icon,
	label,
	children,
}: {
	icon: LucideIcon;
	/** For screen readers; the icon says it to everyone else. */
	label: string;
	children: ReactNode;
}) {
	return (
		<p className="flex min-h-13 min-w-0 gap-3 border-b border-border py-3.75 text-body last:border-b-0">
			<Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
			<span className="sr-only">{label}</span>
			<span className="min-w-0 font-medium break-words whitespace-pre-wrap @max-[14rem]:hyphens-auto">
				{children}
			</span>
		</p>
	);
}

/** An event to read: what and when on the ground, below it where, how often and who entered it. */
export function EventDetails({
	event,
	occurrence,
	picture,
	canEdit,
	error,
	onEdit,
	onExport,
}: {
	event: CalendarEvent;
	/** The tapped date; an event opened from a push link has none. */
	occurrence: EventOccurrence | null;
	/** The tapped photo, which grows into the one of the stage. */
	picture: HTMLElement | null;
	/** The API lets only its creator and WG admins change an event. */
	canEdit: boolean;
	error: string | null;
	onEdit: () => void;
	onExport: (() => void) | null;
}) {
	const t = useTranslations('events');
	const render = useMessage();
	const dayText = useDayText();
	const { members } = useWg();
	const shown = occurrence ?? event;
	const start = eventDateForDisplay(shown.startsAt, shown.allDay);
	const { from, to, until } = useEventTimes()(shown);
	const range = to ? t('time.range', { from, to }) : from;
	const creator = members.find((member) => member.id === event.createdByMemberId);

	return (
		<div className="flex min-h-0 flex-col">
			<div className={SHEET_SCROLL}>
				<EventStage title={shown.title} date={start} from={picture}>
					<h3
						className="max-w-[62%] @max-[14rem]:max-w-full leading-[1.02] font-extrabold tracking-[-0.045em] [overflow-wrap:anywhere]"
						style={titleSize(shown.title, 0.58, 2.5)}
					>
						{shown.title}
					</h3>
					<p className="mt-auto flex max-w-[62%] @max-[14rem]:max-w-full flex-col pt-4 pb-3 text-lg leading-snug font-semibold *:first-letter:uppercase">
						<span>{dayText(start)}</span>
						{shown.allDay ? (
							<span>{until ?? from}</span>
						) : (
							<span className="text-[length:max(1.25rem,min(1.5rem,6.4cqw))] leading-tight font-extrabold tracking-tight">
								{range}
							</span>
						)}
					</p>
				</EventStage>
				<div className={SHEET_BODY}>
					{error && (
						<Alert variant="destructive" className="mb-2">
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}
					{shown.location && (
						<Fact icon={MapPin} label={t('form.location')}>
							{shown.location}
						</Fact>
					)}
					{event.recurrence && (
						<Fact icon={Repeat} label={t('recurrence.label')}>
							<span className="inline-block first-letter:uppercase">
								{render(recurrenceLabel(event.recurrence))}
							</span>
						</Fact>
					)}
					{shown.description && (
						<Fact icon={AlignLeft} label={t('form.note')}>
							{shown.description}
						</Fact>
					)}
					{creator && (
						<p className="flex min-h-13 min-w-0 items-center gap-2.5 pt-3 text-body text-muted-foreground">
							<MemberAvatar name={creator.name} size={28} className="-ml-1" />
							<span className="min-w-0 break-words @max-[14rem]:hyphens-auto">
								{t('edit.createdBy', { name: creator.name })}
							</span>
						</p>
					)}
					{!canEdit && (
						<DrawerDescription className="pt-1 text-meta">{t('edit.readOnly')}</DrawerDescription>
					)}
				</div>
			</div>
			{(canEdit || onExport) && (
				<DrawerFooter className={SHEET_FOOTER}>
					{canEdit ? (
						<Button size="lg" onClick={onEdit}>
							{t('edit.edit')}
						</Button>
					) : (
						<Button size="lg" onClick={() => onExport?.()}>
							{t('edit.addToCalendar')}
						</Button>
					)}
				</DrawerFooter>
			)}
		</div>
	);
}
