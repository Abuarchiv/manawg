'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';

export interface MentionMember {
	id: string;
	name: string;
}

interface MentionAutocompleteProps {
	listboxId: string;
	items: MentionMember[];
	activeIndex: number;
	onSelect: (member: MentionMember) => void;
	onHoverIndex: (index: number) => void;
}

const MAX_MENTION_SUGGESTIONS = 6;

/** Build a stable option ID for ARIA aria-activedescendant wiring. */
export function mentionOptionId(listboxId: string, index: number): string {
	return `${listboxId}-opt-${index}`;
}

/** Filter members by query — exposed so the parent combobox can drive activeIndex/keyboard. */
export function filterMentionMembers(members: MentionMember[], query: string): MentionMember[] {
	const needle = query.toLowerCase();
	return members
		.filter((member) => member.name.toLowerCase().startsWith(needle))
		.slice(0, MAX_MENTION_SUGGESTIONS);
}

export function MentionAutocomplete({
	listboxId,
	items,
	activeIndex,
	onSelect,
	onHoverIndex,
}: MentionAutocompleteProps) {
	const t = useTranslations('chat.composer');
	const listRef = useRef<HTMLUListElement>(null);

	useEffect(() => {
		if (activeIndex < 0) return;
		const option = listRef.current?.querySelector(
			`[id="${mentionOptionId(listboxId, activeIndex)}"]`,
		);
		option?.scrollIntoView({ block: 'nearest' });
	}, [activeIndex, listboxId]);

	if (items.length === 0) return null;

	return (
		<ul
			id={listboxId}
			ref={listRef}
			// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: <ul role="listbox"> is the standard WAI-ARIA combobox popup markup.
			role="listbox"
			aria-label={t('mentionAria')}
			className="absolute inset-x-3 bottom-[calc(100%+0.25rem)] z-10 max-h-[min(15rem,calc(100dvh_-_9rem))] overflow-y-auto overscroll-contain rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-float"
		>
			{items.map((member, index) => {
				const isActive = index === activeIndex;
				return (
					// biome-ignore lint/a11y/useFocusableInteractive: WAI-ARIA combobox option — selection is driven by the textarea's aria-activedescendant, so options are intentionally not in the tab order.
					<li
						key={member.id}
						id={mentionOptionId(listboxId, index)}
						// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: <li role="option"> is the standard WAI-ARIA combobox option markup.
						role="option"
						aria-selected={isActive}
						onMouseDown={(event) => {
							// Prevent textarea blur before click handler fires.
							event.preventDefault();
							onSelect(member);
						}}
						onMouseEnter={() => onHoverIndex(index)}
						className={cn(
							'flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5 text-body font-semibold active:bg-secondary',
							isActive && 'bg-secondary',
						)}
					>
						<MemberAvatar name={member.name} size={32} />
						<span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{member.name}</span>
					</li>
				);
			})}
		</ul>
	);
}
