'use client';

import { useTranslations } from 'next-intl';
import { type ReactElement, useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import { SubmitButton } from '@/components/wg/SubmitButton';
import { readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import {
	type AnnouncementEditResult,
	rebaseAnnouncementEdit,
} from '@/features/announcements/announcement-edits';
import type {
	Announcement,
	AnnouncementKind,
} from '@/features/announcements/components/announcement-types';
import { type Message, useMessage } from '@/shared/i18n/message';
import { AnnouncementFields } from './AnnouncementFields';
import { PostImage } from './PostImage';
import { SheetBody } from './SheetBody';

interface AnnouncementEditDrawerProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	announcement: Announcement;
	authorName: string;
	actionSubject: string;
	/** Where an unsaved edit waits when the sheet is closed. */
	draftKey: string;
	/** Resolves 'saved' to close; otherwise the drawer stays open and shows the error. */
	onSave: (
		base: Announcement,
		next: { content: string; kind: AnnouncementKind },
	) => Promise<AnnouncementEditResult>;
}

/**
 * Edit text and type of an own post. Mounted per open; the drawer pins the version it opened on
 * and moves it only after a version conflict, once the reloaded post arrived.
 */
export function AnnouncementEditDrawer({
	open,
	onOpenChange,
	announcement,
	authorName,
	actionSubject,
	draftKey,
	onSave,
}: AnnouncementEditDrawerProps): ReactElement {
	const t = useTranslations('pinboard.edit');
	const render = useMessage();
	const [base, setBase] = useState(announcement);
	const [awaitingRebase, setAwaitingRebase] = useState(false);
	const [draft] = useState(() =>
		readDraft<{ content?: string; kind?: AnnouncementKind }>(draftKey),
	);
	const [content, setContent] = useState(draft?.content || base.content);
	const [kind, setKind] = useState<AnnouncementKind>(draft?.kind ?? base.kind);
	const [error, setError] = useState<Message | null>(null);
	const [saving, setSaving] = useState(false);
	const savingRef = useRef(false);
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const trimmed = content.trim();
	const unchanged = trimmed === base.content.trim() && kind === base.kind;

	useEffect(() => {
		if (!awaitingRebase || announcement.updatedAt === base.updatedAt) return;
		const next = rebaseAnnouncementEdit(base, announcement, { content, kind });
		setContent(next.content);
		setKind(next.kind);
		setBase(announcement);
		setAwaitingRebase(false);
	}, [awaitingRebase, base, announcement, content, kind]);

	useEffect(() => {
		if (unchanged) removeDraft(draftKey);
		else writeDraft(draftKey, { content, kind });
	}, [content, draftKey, kind, unchanged]);

	function change(next: { content?: string; kind?: AnnouncementKind }) {
		if (next.content !== undefined) setContent(next.content);
		if (next.kind) setKind(next.kind);
		setError(null);
	}

	async function save() {
		if (savingRef.current || !trimmed) return;
		if (unchanged) {
			onOpenChange(false);
			return;
		}
		savingRef.current = true;
		setSaving(true);
		setError(null);
		try {
			const result = await onSave(base, { content: trimmed, kind });
			if (result === 'saved') {
				removeDraft(draftKey);
				onOpenChange(false);
				return;
			}
			setError(result.error);
			if (result.conflict) setAwaitingRebase(true);
		} finally {
			savingRef.current = false;
			setSaving(false);
		}
	}

	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!saving) onOpenChange(next);
			}}
		>
			<DrawerContent initialFocus={textareaRef} aria-busy={saving}>
				<SheetBar title={t('title')} />
				<SheetBody
					footer={
						<DrawerFooter>
							{error && (
								<Alert variant="destructive">
									<AlertDescription>{render(error)}</AlertDescription>
								</Alert>
							)}
							<SubmitButton
								missing={trimmed ? null : 'text'}
								pending={saving}
								onClick={() => (trimmed ? void save() : textareaRef.current?.focus())}
							>
								{t('save')}
							</SubmitButton>
						</DrawerFooter>
					}
				>
					<AnnouncementFields
						id={`edit-content-${announcement.id}`}
						authorName={authorName}
						content={content}
						onContentChange={(next) => change({ content: next })}
						kind={kind}
						onKindChange={(next) => change({ kind: next })}
						textareaRef={textareaRef}
						busy={saving}
						hasImage={Boolean(announcement.imageUrl)}
					>
						{announcement.imageUrl && (
							<PostImage
								url={announcement.imageUrl}
								actionSubject={actionSubject}
								className="aspect-[4/3]"
							/>
						)}
					</AnnouncementFields>
					{draft && !unchanged && (
						<Button
							variant="ghost"
							disabled={saving}
							className="self-start px-0 text-muted-foreground hover:bg-transparent active:bg-transparent"
							onClick={() => change(base)}
						>
							{t('discard')}
						</Button>
					)}
				</SheetBody>
			</DrawerContent>
		</Drawer>
	);
}
