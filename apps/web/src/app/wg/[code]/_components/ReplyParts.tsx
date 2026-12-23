import { SendHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { QUICK_REACTIONS } from '@/features/chat/chat-pure';
import { cn } from '@/shared/lib/cn';

/** A tap on one of them is the whole answer, as below any story. The chosen one grows on its way. */
export function QuickReactions({
	sending,
	onPick,
	className,
}: {
	sending: boolean;
	onPick: (emoji: string) => void;
	className?: string;
}) {
	const t = useTranslations('chat.menu');
	const [picked, setPicked] = useState<string | null>(null);
	return (
		<div className={cn('grid grid-cols-6 justify-items-center', className)}>
			{QUICK_REACTIONS.map((emoji) => (
				<button
					key={emoji}
					type="button"
					aria-label={t('reactWith', { emoji })}
					aria-disabled={sending}
					// Keeps the field focused, or this row would be gone before the click arrives.
					onPointerDown={(event) => event.preventDefault()}
					onClick={() => {
						if (sending) return;
						setPicked(emoji);
						onPick(emoji);
					}}
					className={cn(
						'flex size-[48px] max-w-full items-center justify-center rounded-full text-[30px] outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-[transform,opacity] motion-safe:duration-300 motion-safe:active:scale-140',
						sending && (picked === emoji ? 'motion-safe:scale-150' : 'opacity-35'),
					)}
				>
					{emoji}
				</button>
			))}
		</div>
	);
}

export function SendButton({ sending }: { sending: boolean }) {
	const t = useTranslations('home.stories');
	return (
		<button
			type="submit"
			aria-label={t('replySend')}
			aria-disabled={sending}
			// The field keeps the focus, and with it the keyboard, until the reply is out.
			onPointerDown={(event) => event.preventDefault()}
			className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-[#17181a] text-white outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:animate-in motion-safe:duration-150 motion-safe:zoom-in-50 dark:bg-yellow dark:text-on-yellow aria-disabled:opacity-60"
		>
			<SendHorizontal className="size-[20px]" aria-hidden />
		</button>
	);
}
