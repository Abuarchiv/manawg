'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, type RefObject, useEffect, useRef } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { ThingPhoto } from '@/components/ui/thing';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { boardThing } from '@/features/announcements/announcement-card-model';
import { ANNOUNCEMENT_KINDS } from '@/features/announcements/announcement-workflow';
import { CONTENT_MAX } from '@/features/announcements/constants';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import type { AnnouncementKind } from './announcement-types';

/** A post being written, laid out as it will stand on the board, and below it what kind it is. */
export function AnnouncementFields({
	id,
	authorName,
	content,
	onContentChange,
	kind,
	onKindChange,
	textareaRef,
	busy,
	describedBy,
	hasImage,
	children,
}: {
	id: string;
	authorName: string;
	content: string;
	onContentChange: (value: string) => void;
	kind: AnnouncementKind;
	onKindChange: (kind: AnnouncementKind) => void;
	textareaRef: RefObject<HTMLTextAreaElement | null>;
	busy: boolean;
	describedBy?: string | undefined;
	/** The post has a picture of its own, so ours stays away. */
	hasImage: boolean;
	/** What else belongs to the post itself, between the text and the kind. */
	children?: ReactNode;
}) {
	const locale = useLocale() as Locale;
	const t = useTranslations('pinboard');
	const kindsRef = useRef<HTMLDivElement>(null);
	// The chosen kind can lie beyond the edge of its line. Only the line scrolls, never the sheet.
	useEffect(() => {
		const line = kindsRef.current;
		const chosen = line?.querySelector<HTMLElement>(`[data-kind=${kind}]`);
		if (line && chosen)
			line.scrollLeft = chosen.offsetLeft - (line.clientWidth - chosen.clientWidth) / 2;
	}, [kind]);
	const thing = hasImage ? undefined : boardThing({ kind, imageUrl: null }, content, locale);
	return (
		<>
			<div className="flex min-w-0 gap-2.5">
				<MemberAvatar name={authorName} size={48} className="@max-[14rem]:hidden" />
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
						<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
							{authorName}
						</span>
						<span className="text-meta text-muted-foreground">{t('fields.to')}</span>
					</p>
					<div className="flex min-w-0 items-start gap-3">
						<Textarea
							ref={textareaRef}
							id={id}
							aria-label={t('fields.text')}
							value={content}
							onChange={(event) => onContentChange(event.target.value)}
							readOnly={busy}
							aria-busy={busy}
							maxLength={CONTENT_MAX}
							rows={3}
							aria-describedby={describedBy}
							placeholder={t(`fields.placeholder.${kind}`)}
							className={cn(
								hasImage ? 'min-h-14' : 'min-h-24',
								'min-w-0 flex-1 resize-none rounded-none border-0 bg-transparent p-0 read-only:opacity-60 focus-visible:ring-0',
								// Important: the global minimum size for form fields is not in a layer.
								content.length > 160
									? 'text-base! leading-[1.5rem]'
									: 'text-xl! leading-[1.75rem] font-semibold',
							)}
						/>
						{thing && (
							<span className="flex size-22 shrink-0 items-center justify-center @max-[20rem]:size-14 @max-[14rem]:hidden">
								<ThingPhoto
									key={thing}
									thing={thing}
									box={88}
									style={{ width: 'auto', height: 'auto' }}
									className="thing-shadow max-h-full max-w-full [--turn:6deg] rotate-(--turn) motion-safe:animate-story-thing"
								/>
							</span>
						)}
					</div>
				</div>
			</div>
			{children}
			{/* One line that scrolls; the padding keeps the focus ring inside it. */}
			<div
				ref={kindsRef}
				className="relative -mx-5 -my-1 shrink-0 overflow-x-auto px-5 py-1 [scrollbar-width:none] motion-safe:scroll-smooth"
			>
				<ToggleGroup
					value={[kind]}
					onValueChange={(values) => {
						const selected = ANNOUNCEMENT_KINDS.find((option) => option === values[0]);
						if (selected) onKindChange(selected);
					}}
					disabled={busy}
					aria-label={t('fields.kind')}
					className="max-w-none flex-nowrap"
				>
					{ANNOUNCEMENT_KINDS.map((option) => (
						<ToggleGroupItem
							key={option}
							value={option}
							data-kind={option}
							className="max-w-none shrink-0 bg-secondary whitespace-nowrap aria-pressed:bg-foreground aria-pressed:text-background"
						>
							{t(`kind.${option}`)}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</div>
		</>
	);
}
