'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { ReuseSheetSlot } from '@/features/chat/components/reuse-sheet-slot';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';

const loadSheet = () => import('./ChatReuseSheet').then((module) => module.ChatReuseSheet);
// Closed on arrival, so it loads after the history is on screen.
const ChatReuseSheet = dynamic(whenOnline(loadSheet), { ssr: false });

/** Lets a chat message go on to the list, the calendar or the expenses, like a post on the board. */
export function ChatReuse({ children }: { children: ReactNode }) {
	usePreload(loadSheet);
	return <ReuseSheetSlot value={ChatReuseSheet}>{children}</ReuseSheetSlot>;
}
