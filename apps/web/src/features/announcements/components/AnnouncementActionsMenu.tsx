'use client';

import {
	CheckCircle2,
	Copy,
	Forward,
	MoreHorizontal,
	Pencil,
	Pin,
	PinOff,
	Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import type { PostReactionProps } from './AnnouncementActions';
import { useCopyText } from './use-copy-text';

interface AnnouncementActionsMenuProps {
	actionSubject: string;
	/** The whole text as it was written. */
	content: string;
	/** What the post asks for, when its row has no button for it. */
	reaction: PostReactionProps | null;
	isPinned: boolean;
	canModerate: boolean;
	canEdit: boolean;
	canResolve: boolean;
	canReuse: boolean;
	deletePending: boolean;
	pinPending: boolean;
	statusPending: boolean;
	onTogglePinned: () => void;
	onResolve: () => void;
	onEdit: () => void;
	onReuse: () => void;
	onDelete: () => void;
}

/** The ⋯ menu of a post: what has no button in its row, and moderation. */
export function AnnouncementActionsMenu({
	actionSubject,
	content,
	reaction,
	isPinned,
	canModerate,
	canEdit,
	canResolve,
	canReuse,
	deletePending,
	pinPending,
	statusPending,
	onTogglePinned,
	onResolve,
	onEdit,
	onReuse,
	onDelete,
}: AnnouncementActionsMenuProps) {
	const t = useTranslations('pinboard.card');
	const copy = useCopyText();
	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={<Button variant="ghost" size="icon" />}
				className="shrink-0 group-data-featured/post:bg-secondary"
				aria-label={t('actionsAria', { subject: actionSubject })}
				disabled={deletePending}
			>
				<MoreHorizontal aria-hidden />
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				className="w-64 max-w-[calc(100vw-0.5rem)] hyphens-auto [overflow-wrap:anywhere]"
			>
				<DropdownMenuGroup>
					{reaction && (
						<DropdownMenuItem
							onClick={() => reaction.onReact(reaction.reaction)}
							disabled={reaction.pending}
							aria-label={t('reactAria', { label: reaction.label, subject: actionSubject })}
						>
							<reaction.icon aria-hidden /> {reaction.label}
						</DropdownMenuItem>
					)}
					{canResolve && (
						<DropdownMenuItem
							onClick={onResolve}
							disabled={statusPending}
							aria-label={t('resolveAria', { subject: actionSubject })}
						>
							{statusPending ? <Spinner /> : <CheckCircle2 aria-hidden />}
							{t('resolve')}
						</DropdownMenuItem>
					)}
					{canModerate && (
						<DropdownMenuItem
							onClick={onTogglePinned}
							disabled={pinPending}
							aria-label={t(isPinned ? 'unpinAria' : 'pinAria', { subject: actionSubject })}
						>
							{pinPending ? <Spinner /> : isPinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
							{t(isPinned ? 'unpin' : 'pin')}
						</DropdownMenuItem>
					)}
					{canEdit && (
						<DropdownMenuItem
							onClick={onEdit}
							aria-label={t('editAria', { subject: actionSubject })}
						>
							<Pencil aria-hidden /> {t('edit')}
						</DropdownMenuItem>
					)}
					{canReuse && (
						<DropdownMenuItem
							onClick={onReuse}
							aria-label={t('reuseAria', { subject: actionSubject })}
						>
							<Forward aria-hidden /> {t('reuse')}
						</DropdownMenuItem>
					)}
					{content && (
						<DropdownMenuItem
							onClick={() => void copy(content)}
							aria-label={t('copyAria', { subject: actionSubject })}
						>
							<Copy aria-hidden /> {t('copy')}
						</DropdownMenuItem>
					)}
				</DropdownMenuGroup>
				{canModerate && (
					<>
						<DropdownMenuSeparator />
						<DropdownMenuItem
							variant="destructive"
							onClick={onDelete}
							aria-label={t('removeAria', { subject: actionSubject })}
						>
							<Trash2 aria-hidden /> {t('remove')}
						</DropdownMenuItem>
					</>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
