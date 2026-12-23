'use client';

import {
	CheckCircle2,
	Copy,
	ListChecks,
	type LucideIcon,
	MoreHorizontal,
	Pencil,
	Pin,
	PinOff,
	Receipt,
	Sparkles,
	Trash2,
	Undo2,
} from 'lucide-react';
import Link from 'next/link';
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
import { useToast } from '@/components/ui/Toast';
import { copyText } from '@/core/utils/clipboard';
import {
	CONVERSION_TARGETS,
	type ConversionTarget,
} from '@/features/announcements/announcement-card-model';
import { getAnnouncementPrefillHref } from '@/features/announcements/announcement-prefill';
import { REACTION_ICONS } from './AnnouncementActions';
import type { ReactionKey } from './announcement-types';

const CONVERSION_ICONS: Record<ConversionTarget, LucideIcon> = {
	shopping: ListChecks,
	chore: Sparkles,
	expense: Receipt,
};

interface AnnouncementActionsMenuProps {
	actionSubject: string;
	shareCode: string;
	/** Prefill for turning a manual post into a shopping item, chore or expense; null otherwise. */
	prefill: Parameters<typeof getAnnouncementPrefillHref>[2] | null;
	bodyText: string;
	/** What the post asks for, when its row has no button for it. */
	reaction: ReactionKey | null;
	reactionPending: (key: ReactionKey) => boolean;
	reactionLabel: (key: ReactionKey) => string;
	isTaker: boolean;
	isPinned: boolean;
	canModerate: boolean;
	canEdit: boolean;
	canResolve: boolean;
	deletePending: boolean;
	pinPending: boolean;
	statusPending: boolean;
	onReact: (key: ReactionKey) => void;
	onTogglePinned: () => void;
	onToggleStatus: () => void;
	onEdit: () => void;
	onDelete: () => void;
}

/** The ⋯ menu of a post: what has no button in its row, moderation and turning it into something else. */
export function AnnouncementActionsMenu({
	actionSubject,
	shareCode,
	prefill,
	bodyText,
	reaction,
	reactionPending,
	reactionLabel,
	isTaker,
	isPinned,
	canModerate,
	canEdit,
	canResolve,
	deletePending,
	pinPending,
	statusPending,
	onReact,
	onTogglePinned,
	onToggleStatus,
	onEdit,
	onDelete,
}: AnnouncementActionsMenuProps) {
	const t = useTranslations('pinboard');
	const toast = useToast();
	const ReactionIcon = reaction && REACTION_ICONS[reaction];

	async function copy(): Promise<void> {
		if (await copyText(bodyText)) toast.success(t('card.copied'));
		else toast.error(t('card.copyFailed'));
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={<Button variant="ghost" size="icon" />}
				className="shrink-0 group-data-featured/post:bg-secondary"
				aria-label={t('card.actionsAria', { subject: actionSubject })}
				disabled={deletePending}
			>
				<MoreHorizontal aria-hidden />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-2rem)]">
				<DropdownMenuGroup>
					{reaction && ReactionIcon && (
						<DropdownMenuItem
							onClick={() => onReact(reaction)}
							disabled={reactionPending(reaction)}
							aria-label={t('card.reactAria', {
								label: reactionLabel(reaction),
								subject: actionSubject,
							})}
						>
							<ReactionIcon aria-hidden /> {reactionLabel(reaction)}
						</DropdownMenuItem>
					)}
					{/* The pressed button undoes it as well; here it stands in words. */}
					{isTaker && (
						<DropdownMenuItem
							onClick={() => onReact('take')}
							disabled={reactionPending('take')}
							aria-label={t('card.untakeAria', { subject: actionSubject })}
						>
							<Undo2 aria-hidden /> {t('card.untake')}
						</DropdownMenuItem>
					)}
					{canResolve && (
						<DropdownMenuItem
							onClick={onToggleStatus}
							disabled={statusPending}
							aria-label={t('card.resolveAria', { subject: actionSubject })}
						>
							{statusPending ? <Spinner /> : <CheckCircle2 aria-hidden />}
							{t('card.resolve')}
						</DropdownMenuItem>
					)}
					{canModerate && (
						<DropdownMenuItem
							onClick={onTogglePinned}
							disabled={pinPending}
							aria-label={t(isPinned ? 'card.unpinAria' : 'card.pinAria', {
								subject: actionSubject,
							})}
						>
							{pinPending ? <Spinner /> : isPinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
							{t(isPinned ? 'card.unpin' : 'card.pin')}
						</DropdownMenuItem>
					)}
					{canEdit && (
						<DropdownMenuItem
							onClick={onEdit}
							aria-label={t('card.editAria', { subject: actionSubject })}
						>
							<Pencil aria-hidden /> {t('card.edit')}
						</DropdownMenuItem>
					)}
					{bodyText && (
						<DropdownMenuItem
							onClick={() => void copy()}
							aria-label={t('card.copyAria', { subject: actionSubject })}
						>
							<Copy aria-hidden /> {t('card.copy')}
						</DropdownMenuItem>
					)}
				</DropdownMenuGroup>
				{prefill && (
					<>
						<DropdownMenuSeparator />
						<DropdownMenuGroup>
							{CONVERSION_TARGETS.map((target) => {
								const Icon = CONVERSION_ICONS[target];
								return (
									<DropdownMenuItem
										key={target}
										render={<Link href={getAnnouncementPrefillHref(shareCode, target, prefill)} />}
										aria-label={t(`convert.${target}Aria`, { subject: actionSubject })}
									>
										<Icon aria-hidden /> {t(`convert.${target}`)}
									</DropdownMenuItem>
								);
							})}
						</DropdownMenuGroup>
					</>
				)}
				{canModerate && (
					<>
						<DropdownMenuSeparator />
						<DropdownMenuItem
							variant="destructive"
							onClick={onDelete}
							aria-label={t('card.removeAria', { subject: actionSubject })}
						>
							<Trash2 aria-hidden /> {t('card.remove')}
						</DropdownMenuItem>
					</>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
