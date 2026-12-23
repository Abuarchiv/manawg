'use client';

import { useTranslations } from 'next-intl';
import { type ReactElement, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { SheetBar } from '@/components/wg/SheetBar';
import {
	type AnnouncementEditResult,
	rebaseAnnouncementEdit,
} from '@/features/announcements/announcement-edits';
import type {
	Announcement,
	AnnouncementKind,
} from '@/features/announcements/components/announcement-types';
import { AnnouncementFields } from './AnnouncementFields';

interface AnnouncementEditDrawerProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	announcement: Announcement;
	/** Resolves 'saved' to close; otherwise the drawer stays open and the page shows the error. */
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
	onSave,
}: AnnouncementEditDrawerProps): ReactElement {
	const t = useTranslations('pinboard.edit');
	const [base, setBase] = useState(announcement);
	const [awaitingRebase, setAwaitingRebase] = useState(false);
	const [content, setContent] = useState(base.content);
	const [kind, setKind] = useState<AnnouncementKind>(base.kind);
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

	async function save() {
		if (savingRef.current || !trimmed) return;
		if (unchanged) {
			onOpenChange(false);
			return;
		}
		savingRef.current = true;
		setSaving(true);
		try {
			const result = await onSave(base, { content: trimmed, kind });
			if (result === 'saved') onOpenChange(false);
			else if (result === 'conflict') setAwaitingRebase(true);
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
				<div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-2 pb-5">
					<AnnouncementFields
						id={`edit-content-${announcement.id}`}
						content={content}
						onContentChange={setContent}
						kind={kind}
						onKindChange={setKind}
						textareaRef={textareaRef}
						busy={saving}
						showThing={!announcement.imageUrl}
					/>
					{announcement.imageUrl && (
						<p className="text-meta text-muted-foreground">{t('imageKept')}</p>
					)}
				</div>
				<DrawerFooter>
					<Button
						type="button"
						size="lg"
						className="w-full"
						onClick={() => void save()}
						disabled={saving || !trimmed}
					>
						{saving && <Spinner data-icon="inline-start" aria-hidden />}
						{saving ? t('saving') : t('save')}
					</Button>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
}
