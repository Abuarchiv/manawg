'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useId, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { useToast } from '@/components/ui/Toast';
import { ThingPhoto } from '@/components/ui/thing';
import { CalendarLeaf } from '@/components/wg/CalendarLeaf';
import { SheetBar } from '@/components/wg/SheetBar';
import { SubmitButton } from '@/components/wg/SubmitButton';
import { useWg } from '@/components/wg/WgContextProvider';
import {
	buildAnnouncementPrefill,
	getAnnouncementPrefillHref,
} from '@/features/announcements/announcement-prefill';
import { type Appointment, appointmentDate } from '@/features/announcements/appointment';
import { appointmentFromText } from '@/features/announcements/appointment-from-text';
import { useCalendarEntry } from '@/features/announcements/hooks/use-calendar-entry';
import { guessReuseTarget, isList } from '@/features/announcements/reuse-target';
import type { Locale } from '@/shared/i18n/locale';
import { handOverList } from '@/shared/lib/handed-list';
import { AppointmentFields } from './AppointmentFields';
import { SheetBody } from './SheetBody';

const TARGETS = [
	{ target: 'shopping', thing: 'tote' },
	{ target: 'chore', thing: 'broom' },
	{ target: 'expense', thing: 'receipt' },
] as const;

const ROW =
	'flex min-h-15 w-full items-center gap-4 px-5 py-1.5 text-left text-body font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset active:bg-foreground/5';

const takeFocus = (element: HTMLElement | null) => element?.focus({ preventScroll: true });

function Row({
	picture,
	label,
	hint,
}: {
	picture: ReactNode;
	label: string;
	/** Set on the suggested row. */
	hint?: { id: string; text: string } | undefined;
}) {
	return (
		<>
			<span aria-hidden className="flex w-14 shrink-0 justify-center @max-[12rem]:hidden">
				{picture}
			</span>
			<span className="min-w-0 [overflow-wrap:anywhere]">
				{label}
				{hint && (
					<span id={hint.id} className="block text-meta font-normal text-muted-foreground">
						{hint.text}
					</span>
				)}
			</span>
		</>
	);
}

/** Where a post can go on: into the calendar right here, or as a filled in form on its own page. */
export function PostReuseSheet({
	open,
	onOpenChange,
	text,
	hasAppointment,
	actionSubject,
	finalFocus,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	text: string;
	/** Such a post went into the calendar when it was written. */
	hasAppointment: boolean;
	actionSubject: string;
	/** Where the focus goes on closing, if not back to what opened the sheet. */
	finalFocus?: (() => HTMLElement | boolean) | undefined;
}) {
	const t = useTranslations('pinboard.reuse');
	const locale = useLocale() as Locale;
	const toast = useToast();
	const { wg, identity } = useWg();
	const addToCalendar = useCalendarEntry(wg.shareCode, identity.memberId);
	const [when] = useState<Appointment>(() => appointmentFromText(text, new Date(), locale));
	const [suggested] = useState(() => guessReuseTarget(text, new Date(), locale));
	const hintId = useId();
	const [appointment, setAppointment] = useState<Appointment | null>(null);
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);
	const prefill = {
		...buildAnnouncementPrefill(text, locale),
		list: isList(text) ? text : undefined,
	};
	const choices = [...(hasAppointment ? [] : [{ target: 'calendar' } as const]), ...TARGETS].sort(
		(a, b) => Number(b.target === suggested) - Number(a.target === suggested),
	);

	async function save(at: Appointment) {
		if (pending) return;
		setPending(true);
		setFailed(false);
		if (await addToCalendar(text, at)) {
			toast.success(t('calendarSaved'));
			onOpenChange(false);
		} else setFailed(true);
		setPending(false);
	}

	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!pending) onOpenChange(next);
			}}
		>
			<DrawerContent aria-busy={pending} {...(finalFocus ? { finalFocus } : {})}>
				<SheetBar title={t(appointment ? 'calendar' : 'title')} />
				{appointment ? (
					<SheetBody
						footer={
							<DrawerFooter>
								{failed && (
									<Alert variant="destructive">
										<AlertDescription>{t('calendarFailed')}</AlertDescription>
									</Alert>
								)}
								<SubmitButton
									missing={null}
									pending={pending}
									onClick={() => void save(appointment)}
								>
									{t('calendarSave')}
								</SubmitButton>
							</DrawerFooter>
						}
					>
						{/* The row that was tapped is gone, so the text takes the focus. */}
						<p
							ref={takeFocus}
							tabIndex={-1}
							className="line-clamp-4 shrink-0 text-lg leading-snug font-semibold outline-none [overflow-wrap:anywhere]"
						>
							{text}
						</p>
						<AppointmentFields value={appointment} onChange={setAppointment} disabled={pending} />
					</SheetBody>
				) : (
					<ul className="@container min-h-0 overflow-y-auto pb-3">
						{choices.map((choice) => {
							const hint =
								choice.target === suggested ? { id: hintId, text: t('suggested') } : undefined;
							const shared = {
								'aria-label': t(`${choice.target}Aria`, { subject: actionSubject }),
								'aria-describedby': hint?.id,
								className: ROW,
							};
							return (
								<li key={choice.target}>
									{choice.target === 'calendar' ? (
										<button
											{...shared}
											type="button"
											tabIndex={0}
											onClick={() => setAppointment(when)}
										>
											<Row
												picture={<CalendarLeaf date={appointmentDate(when)} width="2.75rem" />}
												label={t('calendar')}
												hint={hint}
											/>
										</button>
									) : (
										<Link
											{...shared}
											// The address carries the text: it is asked for only once it is chosen.
											prefetch={false}
											href={getAnnouncementPrefillHref(wg.shareCode, choice.target, prefill)}
											onClick={() => {
												if (choice.target === 'shopping' && prefill.list)
													handOverList(prefill.list);
											}}
										>
											<Row
												picture={
													<ThingPhoto thing={choice.thing} box={56} className="thing-shadow" />
												}
												label={t(choice.target)}
												hint={hint}
											/>
										</Link>
									)}
								</li>
							);
						})}
					</ul>
				)}
			</DrawerContent>
		</Drawer>
	);
}
