import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { CHAT_FRAME_STYLE } from '@/features/chat/chat-frame';
import { ChatHeader } from '@/features/chat/components/ChatHeader';
import { ChatBubbleSkeletons } from '@/features/chat/components/ChatPlaceholder';
import styles from '@/features/chat/components/chat.module.css';

// Mirrors page.tsx (frame, header, history, composer) so nothing shifts while loading.
export default function ChatLoading() {
	const t = useTranslations('chat.page');
	return (
		<div
			data-chat-frame
			className={`${styles.room} ${styles.wall} flex min-h-0 flex-col`}
			style={CHAT_FRAME_STYLE}
		>
			<ChatHeader />
			<output
				className="flex min-h-0 flex-1 flex-col"
				aria-label={t('loadingAria')}
				aria-busy="true"
			>
				<div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
					<ChatBubbleSkeletons />
				</div>
				<div className="shrink-0 px-3 pt-2 pb-[calc(var(--safe-area-bottom,0px)+0.625rem)]">
					<Skeleton className="h-12 rounded-full bg-(--glass)" />
				</div>
			</output>
		</div>
	);
}
