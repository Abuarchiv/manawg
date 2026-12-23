import { SendHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { QUICK_REACTIONS } from '@/features/chat/chat-pure';
import { cn } from '@/shared/lib/cn';

/** A tap on one of them is the whole answer, as below any story. */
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
					onClick={() => onPick(emoji)}
					className="flex size-12 max-w-full items-center justify-center rounded-full text-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-140 aria-disabled:opacity-60"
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
			className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#17181a] text-white outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:animate-in motion-safe:duration-150 motion-safe:zoom-in-50 dark:bg-yellow dark:text-on-yellow aria-disabled:opacity-60"
		>
			<SendHorizontal className="size-5" aria-hidden />
		</button>
	);
}
