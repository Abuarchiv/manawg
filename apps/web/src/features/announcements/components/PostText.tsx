'use client';

import { useTranslations } from 'next-intl';
import { Fragment, type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { isLongAnnouncementBody } from '@/features/announcements/announcement-card-model';
import { cn } from '@/shared/lib/cn';

/** Web addresses without the punctuation behind them, and words that may not fit one line. */
const PARTS = /(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]}])|([\p{L}]{16,})/giu;

function WebLink({ href }: { href: string }) {
	const tCommon = useTranslations('common');
	const address = href.replace(/^https?:\/\/(www\.)?/i, '');
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={tCommon('opensInNewTab', { label: address })}
			// Above the button that covers the post.
			className="relative rounded-sm font-medium underline decoration-1 underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring"
		>
			{address}
		</a>
	);
}

/** Addresses as links, and long words that may break at a syllable. */
export function withLinks(text: string): ReactNode[] {
	// Two groups: every address sits at index 1, 4, 7 …, every long word right behind it.
	return text.split(PARTS).map((part, index) => {
		if (!part) return null;
		const kind = index % 3;
		return (
			// biome-ignore lint/suspicious/noArrayIndexKey: the parts of a text are static
			<Fragment key={index}>
				{kind === 1 ? (
					<WebLink href={part} />
				) : kind === 2 ? (
					<span className="hyphens-auto">{part}</span>
				) : (
					part
				)}
			</Fragment>
		);
	});
}

/** Text of a post. Addresses can be tapped, and a long text starts shortened. */
export function PostText({
	id,
	text,
	actionSubject,
	shortened,
	className,
}: {
	id: string;
	text: string;
	actionSubject: string;
	/** How a long text starts, as a line-clamp class; without it everything shows. */
	shortened?: string | undefined;
	className?: string;
}) {
	const t = useTranslations('pinboard.card');
	const [expanded, setExpanded] = useState(false);
	const isLong = isLongAnnouncementBody(text);
	return (
		<>
			<p
				id={id}
				className={cn(
					'whitespace-pre-wrap [overflow-wrap:anywhere] @max-[12rem]:hyphens-auto',
					// Safari breaks a long or shortened text into ragged lines with it.
					!isLong && 'text-pretty',
					className,
					// The padding keeps Safari from clipping the last dot of the ellipsis.
					isLong && !expanded && shortened && [shortened, 'pr-1'],
				)}
			>
				{withLinks(text)}
			</p>
			{isLong && shortened && (
				<Button
					variant="ghost"
					size="sm"
					className="mt-1 -ml-3.5 flex w-fit"
					onClick={() => setExpanded((value) => !value)}
					aria-expanded={expanded}
					aria-controls={id}
					aria-label={t(expanded ? 'showLessAria' : 'showMoreAria', { subject: actionSubject })}
				>
					{t(expanded ? 'showLess' : 'showMore')}
				</Button>
			)}
		</>
	);
}
