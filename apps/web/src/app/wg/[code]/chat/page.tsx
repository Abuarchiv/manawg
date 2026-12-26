import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { loadWgViewer } from '@/core/guards/load-wg-viewer';
import { isValidShareCode, normalizeShareCode } from '@/core/utils/share-code';
import { CHAT_FRAME_STYLE } from '@/features/chat/chat-frame';
import type { ChatMessageDto } from '@/features/chat/chat-types';
import { ChatHeader } from '@/features/chat/components/ChatHeader';
import { ChatView } from '@/features/chat/components/ChatView';
import styles from '@/features/chat/components/chat.module.css';
import { loadFixtureWgView } from '@/fixtures/pages';
import { ChatReuse } from './ChatReuse';

interface PageProps {
	params: Promise<{ code: string }>;
}

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
	const t = await getTranslations('meta.pages');
	return { title: t('chat'), robots: { index: false, follow: false } };
}

export default async function ChatPage({ params }: PageProps) {
	const { code: rawCode } = await params;
	const code = normalizeShareCode(rawCode);
	if (!isValidShareCode(code)) notFound();

	const fixture = loadFixtureWgView(code);
	if (fixture === 'not_found') notFound();
	if (fixture) return <ChatPageContent wgRow={fixture.wg} messages={fixture.chatMessages()} />;

	// The layout redirects visitors without a session; a WG they do not belong to is a plain 404.
	const viewer = await loadWgViewer(code);
	if (!viewer?.access) notFound();
	const wgRow = viewer.access;

	// No server-side message loading here: ChatView bootstraps its first page through the
	// membership-gated API, which also checks the expected-member header.
	return <ChatPageContent wgRow={wgRow} messages={[]} />;
}

function ChatPageContent({
	wgRow,
	messages,
}: {
	wgRow: { id: string; shareCode: string };
	messages: ChatMessageDto[];
}) {
	return (
		<div
			data-chat-frame
			className={`${styles.room} ${styles.wall} flex min-h-0 flex-col`}
			style={CHAT_FRAME_STYLE}
		>
			<ChatHeader />
			<ChatReuse>
				<ChatView
					key={wgRow.id}
					wgId={wgRow.id}
					shareCode={wgRow.shareCode}
					initialMessages={messages}
					initialReactions={[]}
				/>
			</ChatReuse>
		</div>
	);
}
