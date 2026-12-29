import { useTranslations } from 'next-intl';
import { EventPicture } from '@/features/events/components/EntryPicture';
import { EVENT_TEMPLATES, type EventTemplate } from '@/features/events/event-templates';
import { useMessage } from '@/shared/i18n/message';

/** Frequent events to pick from; a tap fills in title and repetition. */
export function EventTemplates({
	onPick,
	disabled,
}: {
	onPick: (template: EventTemplate) => void;
	disabled: boolean;
}) {
	const t = useTranslations('events.create');
	const render = useMessage();
	return (
		<fieldset disabled={disabled} className="-mx-5 mt-auto min-w-0">
			<legend className="sr-only">{t('templates')}</legend>
			<div className="flex overflow-x-auto px-3 pt-2 [scrollbar-width:none]">
				{EVENT_TEMPLATES.map((choice) => (
					<button
						key={choice.id}
						type="button"
						tabIndex={0}
						onClick={() => onPick(choice)}
						className="flex w-21.5 shrink-0 flex-col items-center gap-1.5 rounded-xl px-0.5 py-1 text-center text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.94]"
					>
						<span className="flex size-15 items-center justify-center">
							<EventPicture title={render(choice.title)} size={60} />
						</span>
						<span className="w-full hyphens-auto break-words">{render(choice.label)}</span>
					</button>
				))}
			</div>
		</fieldset>
	);
}
