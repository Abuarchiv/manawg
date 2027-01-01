'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { SheetBar } from '@/components/wg/SheetBar';
import type { CalendarEvent, UpdateEventPayload } from '@/features/events/calendar-page-model';
import { DiscardChangesDialog } from '@/features/events/components/DiscardChangesDialog';
import { downloadOccurrenceIcs } from '@/features/events/components/download-ics';
import {
	EventDeleteDialog,
	type EventDeletion,
} from '@/features/events/components/EventDeleteDialog';
import { EventDetails } from '@/features/events/components/EventDetails';
import { EventEditForm } from '@/features/events/components/EventEditForm';
import { EventMenu } from '@/features/events/components/EventMenu';
import type { EventOccurrence } from '@/features/events/events';

interface Opened {
	event: CalendarEvent;
	occurrence: EventOccurrence | null;
}

/** The sheet of an event: to read for everyone, one tap further to change for who may. */
export function EventSheet({
	event,
	occurrence,
	picture,
	canEdit: mayEdit,
	missing,
	actionError,
	finalFocus,
	onClose,
	onUpdate,
	onDelete,
	onUpdateOccurrence,
	onDeleteOccurrence,
}: {
	event: CalendarEvent | null;
	/** The tapped date; an event opened from a push link has none. */
	occurrence: EventOccurrence | null;
	/** The tapped photo, which grows into the one of the stage. */
	picture: HTMLElement | null;
	canEdit: boolean;
	/** Somebody else deleted it while the sheet was open. */
	missing: boolean;
	actionError: string | null;
	/** Where focus goes once the sheet is closed. */
	finalFocus: () => HTMLElement | boolean;
	onClose: () => void;
	onUpdate: (id: string, payload: UpdateEventPayload) => Promise<void>;
	onDelete: (id: string) => Promise<void>;
	onUpdateOccurrence: (
		id: string,
		occurrenceStartsAt: string,
		payload: UpdateEventPayload,
	) => Promise<void>;
	onDeleteOccurrence: (id: string, occurrenceStartsAt: string) => Promise<void>;
}) {
	const t = useTranslations('events');
	// What was opened last stays on the sheet while it slides out.
	const [opened, setOpened] = useState<Opened | null>(null);
	if (event && (opened?.event !== event || opened.occurrence !== occurrence)) {
		setOpened({ event, occurrence });
	}
	const [editing, setEditing] = useState(false);
	const [deletion, setDeletion] = useState<EventDeletion | null>(null);
	const [discarding, setDiscarding] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const open = event !== null;
	const [wasOpen, setWasOpen] = useState(open);
	if (open !== wasOpen) {
		setWasOpen(open);
		// A tap while the last event still slides out must not land in that event's form.
		if (open) {
			setEditing(false);
			setError(null);
		}
	}
	// Set synchronously: state would come too late for the confirm dialog's close-on-click.
	const busyRef = useRef(false);
	const dirtyRef = useRef(false);

	async function run(action: () => Promise<void>, fallback: string): Promise<void> {
		if (busyRef.current) return;
		busyRef.current = true;
		setBusy(true);
		setError(null);
		try {
			await action();
		} catch (cause) {
			setError(cause instanceof Error ? cause.message : fallback);
		} finally {
			busyRef.current = false;
			setBusy(false);
			setDeletion(null);
		}
	}

	const date = opened?.occurrence ?? null;
	const seriesDate = opened?.event.recurrence ? date : null;
	const deletions: EventDeletion[] = !opened?.event.recurrence
		? ['single']
		: date
			? ['occurrence', 'series']
			: ['series'];
	const exportDate = date && (() => downloadOccurrenceIcs(date));
	// An own deletion takes the event off the list before the server has answered.
	const gone = missing && !busy;
	const canEdit = mayEdit && !gone;
	const shownError = error ?? actionError ?? (gone ? t('errors.gone') : null);

	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (next || busyRef.current) return;
				if (dirtyRef.current) setDiscarding(true);
				else onClose();
			}}
			onOpenChangeComplete={(settled) => {
				if (!settled) setOpened(null);
			}}
		>
			<DrawerContent className="overflow-hidden" finalFocus={finalFocus}>
				{opened && (
					<>
						<SheetBar
							title={editing ? t('edit.titleEdit') : t('edit.titleEvent')}
							action={
								canEdit &&
								!editing && (
									<EventMenu
										deletions={deletions}
										onDelete={setDeletion}
										onExport={exportDate}
										disabled={busy}
									/>
								)
							}
						/>
						{editing ? (
							<EventEditForm
								event={opened.event}
								occurrence={seriesDate}
								saving={busy}
								error={shownError}
								dirtyRef={dirtyRef}
								onScopeChange={() => setError(null)}
								onSave={(payload, only) =>
									void run(
										() =>
											only
												? onUpdateOccurrence(opened.event.id, only.startsAt, payload)
												: onUpdate(opened.event.id, payload),
										t('edit.saveFailed'),
									)
								}
							/>
						) : (
							<EventDetails
								event={opened.event}
								occurrence={date}
								picture={picture}
								canEdit={canEdit}
								gone={gone}
								error={shownError}
								onEdit={() => {
									setError(null);
									setEditing(true);
								}}
								onExport={exportDate}
							/>
						)}
						{/* Inside the sheet, so a tap in a dialog does not count as a tap outside it. */}
						<EventDeleteDialog
							kind={deletion}
							title={opened.event.title}
							busy={busy}
							onCancel={() => {
								if (!busyRef.current) setDeletion(null);
							}}
							onConfirm={() =>
								void run(
									() =>
										deletion === 'occurrence' && date
											? onDeleteOccurrence(opened.event.id, date.startsAt)
											: onDelete(opened.event.id),
									t('edit.deleteFailed'),
								)
							}
						/>
						<DiscardChangesDialog
							open={discarding}
							onOpenChange={setDiscarding}
							onDiscard={() => {
								setDiscarding(false);
								onClose();
							}}
						/>
					</>
				)}
			</DrawerContent>
		</Drawer>
	);
}
