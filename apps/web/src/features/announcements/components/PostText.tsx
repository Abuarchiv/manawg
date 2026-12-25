'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button } from '@/components/ui/button';
import { isLongAnnouncementBody } from '@/features/announcements/announcement-card-model';
import { cn } from '@/shared/lib/cn';

/** Web addresses without the punctuation behind them. */
const ADDRESSES = /(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]}])/gi;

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

/** Addresses as links. */
export function withLinks(text: string): ReactNode[] {
	// One group: every second part is an address.
	return text.split(ADDRESSES).map((part, index) =>
		index % 2 ? (
			// biome-ignore lint/suspicious/noArrayIndexKey: the parts of a text are static
			<WebLink key={index} href={part} />
		) : (
			part
		),
	);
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
