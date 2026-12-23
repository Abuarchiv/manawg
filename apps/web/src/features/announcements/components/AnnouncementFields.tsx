'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode, RefObject } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { ThingPhoto } from '@/components/ui/thing';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ANNOUNCEMENT_KINDS } from '@/features/announcements/announcement-workflow';
import { CONTENT_MAX } from '@/features/announcements/constants';
import { cn } from '@/shared/lib/cn';
import { postThing } from '@/shared/things/post-thing';
import type { AnnouncementKind } from './announcement-types';

/** Text of a post as one big sheet of paper, and below it what kind of post it is. */
export function AnnouncementFields({
	id,
	content,
	onContentChange,
	kind,
	onKindChange,
	textareaRef,
	busy,
	invalid = false,
	describedBy,
	showThing = true,
	children,
}: {
	id: string;
	content: string;
	onContentChange: (value: string) => void;
	kind: AnnouncementKind;
	onKindChange: (kind: AnnouncementKind) => void;
	textareaRef: RefObject<HTMLTextAreaElement | null>;
	busy: boolean;
	invalid?: boolean;
	describedBy?: string | undefined;
	/** The photo the post will carry on the board; false once it has a picture of its own. */
	showThing?: boolean;
	/** What else belongs to the post itself (its picture), between the text and the kind. */
	children?: ReactNode;
}) {
	const t = useTranslations('pinboard');
	const thing = showThing ? postThing(content) : undefined;
	return (
		<>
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
				aria-invalid={invalid}
				aria-describedby={describedBy}
				placeholder={t(`fields.placeholder.${kind}`)}
				className={cn(
					'min-h-36 resize-none rounded-none border-0 bg-transparent p-0 font-semibold read-only:opacity-60 focus-visible:ring-0 aria-invalid:ring-0',
					// Important: the global minimum size for form fields is not in a layer.
					content.length > 160
						? 'text-[1.125rem]! leading-[1.5rem] tracking-[-0.018em]'
						: 'text-[1.625rem]! leading-[2rem] tracking-[-0.03em]',
				)}
			/>
			<div className="@container relative">
				{children}
				{thing && (
					<ThingPhoto
						key={thing}
						thing={thing}
						box={104}
						className="thing-shadow absolute @max-[15rem]:hidden right-0 bottom-0 [--turn:8deg] rotate-(--turn) motion-safe:animate-story-thing"
					/>
				)}
			</div>
			<ToggleGroup
				value={[kind]}
				onValueChange={(values) => {
					const selected = ANNOUNCEMENT_KINDS.find((option) => option === values[0]);
					if (selected) onKindChange(selected);
				}}
				disabled={busy}
				aria-label={t('fields.kind')}
				// Breaks the row after the third of five kinds instead of leaving the last one alone.
				className="max-w-72"
			>
				{ANNOUNCEMENT_KINDS.map((option) => (
					<ToggleGroupItem
						key={option}
						value={option}
						className="bg-secondary aria-pressed:bg-foreground aria-pressed:text-background"
					>
						{t(`kind.${option}`)}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</>
	);
}
