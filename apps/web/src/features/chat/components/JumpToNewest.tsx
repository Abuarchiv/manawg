import { useMessageScrollerScrollable } from '@shadcn/react/message-scroller';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { ChevronDownIcon } from '@/components/ui/icons';
import { MessageScrollerButton } from '@/components/ui/message-scroller';
import { haptic } from '@/shared/lib/haptics';
import type { BubbleMessage } from '../chat-types';

/** Round button over the history while scrolled up; counts what others wrote in the meantime. */
export function JumpToNewest({
	messages,
	currentMemberId,
	reducedMotion,
}: {
	messages: readonly BubbleMessage[];
	currentMemberId: string;
	reducedMotion: boolean;
}) {
	const t = useTranslations('chat.view');
	const { end: scrolledUp } = useMessageScrollerScrollable();
	const newestId = messages.at(-1)?.id ?? null;
	const [seenId, setSeenId] = useState(newestId);
	useEffect(() => {
		if (!scrolledUp) setSeenId(newestId);
	}, [scrolledUp, newestId]);

	const seenIndex = messages.findIndex((message) => message.id === seenId);
	const missed =
		seenIndex < 0
			? 0
			: messages
					.slice(seenIndex + 1)
					.filter((message) => message.senderMemberId && message.senderMemberId !== currentMemberId)
					.length;
	return (
		<MessageScrollerButton
			direction="end"
			aria-label={missed > 0 ? t('scrollEndNew', { count: missed }) : t('scrollEnd')}
			behavior={reducedMotion ? 'auto' : 'smooth'}
			// The only field in the history is a message being edited; the button would cover its "save".
			className="group-has-[textarea]/message-scroller:hidden inset-s-auto end-3 size-11 translate-x-0 glass border-0 hover:bg-(--glass) data-[direction=end]:bottom-(--thumb-action-space,4.5rem) rtl:translate-x-0"
			onClick={() => haptic('selection')}
		>
			<ChevronDownIcon aria-hidden className="size-6" />
			{missed > 0 && (
				<span
					aria-hidden
					className="absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-yellow px-1.5 text-xs leading-none text-on-yellow"
				>
					{missed > 99 ? '99+' : missed}
				</span>
			)}
		</MessageScrollerButton>
	);
}
