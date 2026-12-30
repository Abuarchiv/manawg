import { useLocale } from 'next-intl';
import { type CSSProperties, type ReactNode, type Ref, useEffect, useRef, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { CalendarLeaf } from '@/components/wg/CalendarLeaf';
import { LEAD_BOX, LEAD_CARD, LeadPhoto, PersonPanel } from '@/components/wg/lead-card';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { eventThing } from '@/shared/things';

/**
 * As large as the longest word allows, so that only a very long one is broken; `share` is the part
 * of the container the title may fill.
 */
export function titleSize(title: string, share: number): CSSProperties {
	// "WG-Essen" stays in one piece, a longer compound may break at its hyphen.
	const words = title.split(/\s+/).flatMap((word) => (word.length > 12 ? word.split('-') : word));
	const letters = Math.max(...words.map((word) => word.length), 5);
	const longest = Math.min(letters, 12);
	return {
		hyphens: letters > longest ? 'auto' : 'manual',
		fontSize: `max(1.125rem, min(1.75rem, ${Math.round((share * 160) / longest)}cqw))`,
	};
}

/** The thing itself: its photo, else a calendar leaf with the day. */
function EventObject({ title, date }: { title: string; date: Date }) {
	const locale = useLocale() as Locale;
	const thing = eventThing(title, locale);
	return thing ? (
		<ThingPhoto key={thing} thing={thing} box={LEAD_BOX} className="thing-shadow" />
	) : (
		<CalendarLeaf date={date} width="5.25rem" />
	);
}

/**
 * Top of an event sheet, words on the left, the thing on the right. It changes while the title is typed; opened from a row or poster, that photo flies into its place.
 */
export function EventStage({
	title,
	person,
	date,
	from,
	children,
	ref,
}: {
	/** Empty for a new event without a title: there is nothing to show yet. */
	title: string;
	/** Who entered it: the stage has their colour. */
	person: string | null;
	date: Date;
	from?: HTMLElement | null | undefined;
	children: ReactNode;
	ref?: Ref<HTMLDivElement> | undefined;
}) {
	const locale = useLocale() as Locale;
	const pictureRef = useRef<HTMLSpanElement>(null);
	const thing = eventThing(title, locale);
	const [openedWith] = useState(thing);
	useEffect(() => {
		const hero = pictureRef.current?.querySelector('img');
		return flyPhoto(from, hero);
	}, [from]);
	return (
		<PersonPanel
			name={title.trim() ? person : null}
			className={cn('mx-5 shrink-0', !title.trim() && 'bg-transparent px-0 py-0')}
		>
			{/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own border and minimum width */}
			<div
				ref={ref}
				role="group"
				// Takes the focus when a template or a suggestion makes way for the title.
				aria-label={title.trim() || undefined}
				tabIndex={-1}
				className={cn(LEAD_CARD, 'outline-none')}
			>
				{title.trim() && (
					<LeadPhoto>
						<span
							ref={pictureRef}
							className={cn(
								'contents',
								!(from && thing === openedWith) && 'motion-safe:*:animate-story-thing',
							)}
						>
							<EventObject title={title} date={date} />
						</span>
					</LeadPhoto>
				)}
				{children}
			</div>
		</PersonPanel>
	);
}

/** Lower part of an event sheet. */
export const SHEET_BODY = '@container relative flex min-w-0 grow flex-col px-5 pt-4 pb-4';
/** Scroll area of the sheet, with room above the panel for the thing that looks out of it. */
export const SHEET_SCROLL =
	'-mt-3 pt-3 flex min-h-0 grow scroll-pb-4 flex-col overflow-y-auto overscroll-contain';
/** Buttons of the sheet; the content fades out above them. */
export const SHEET_FOOTER =
	'relative bg-popover pt-1 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-4 before:bg-linear-to-t before:from-popover before:to-transparent';
