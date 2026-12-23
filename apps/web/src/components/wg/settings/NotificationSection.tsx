'use client';

import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Switch } from '@/components/animate-ui/components/base/switch';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { QuietHours } from '@/components/wg/settings/QuietHours';
import { Group, Row, TopicPhoto } from '@/components/wg/settings/rows';
import {
	CHAT_NOTIFY_LEVELS,
	CHORE_REMINDER_LEAD_DAYS,
} from '@/core/notifications/notification-preferences';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { NOTIFICATION_PREFERENCES, useNotificationSettings } from './use-notification-settings';

const PUSH_HINT_ID = 'notification-push-hint';

/** The thing a row is about: in colour with a small push while it may ring, grey and lying low while it is off. */
function RowPhoto({ thing, on }: { thing: Thing | null; on: boolean }) {
	return (
		<span aria-hidden className="flex size-13 shrink-0 items-center justify-center">
			<TopicPhoto
				thing={thing}
				box={54}
				className={cn(
					'transition-[filter,opacity,transform] duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)] motion-reduce:transition-none',
					on ? (thing ? 'thing-shadow' : 'shadow-md') : 'scale-80 opacity-45 grayscale',
				)}
			/>
		</span>
	);
}

/** A choice as the second line of its row. The native picker lies over the words, a full 44 px high. */
function ValueSelect<Value extends string | number>({
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: Value;
	options: ReadonlyArray<{ value: Value; label: string }>;
	onChange: (value: Value) => void;
}) {
	return (
		<span className="relative inline-flex max-w-full items-center gap-1 rounded-md has-[select:focus-visible]:ring-3 has-[select:focus-visible]:ring-ring">
			<span aria-hidden>{options.find((option) => option.value === value)?.label}</span>
			<ChevronDown className="size-4 shrink-0" aria-hidden />
			<select
				value={value}
				onChange={(event) => {
					const next = options.find((option) => String(option.value) === event.target.value);
					if (next) onChange(next.value);
				}}
				aria-label={label}
				className="absolute inset-x-0 top-1/2 h-11 -translate-y-1/2 cursor-pointer appearance-none opacity-0"
			>
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</span>
	);
}

export function NotificationSection({ code, memberId }: { code: string; memberId: string }) {
	const t = useTranslations('settings.notifications');
	const {
		status,
		pushActive,
		pushBlocked,
		pushUnsupported,
		pending,
		pushTarget,
		error,
		loadingStatus,
		loadStatus,
		setPushEnabled,
		setPreference,
		saveQuietHours,
		sendTestNotification,
	} = useNotificationSettings({ code, memberId });
	const pushConfigured = status?.pushConfigured !== false;
	// Exactly one hint shows at a time; the switch points at it so a screen reader hears why it is off or disabled.
	const pushHint = !pushConfigured
		? t('notConfigured')
		: pushActive
			? null
			: pushUnsupported
				? t('unsupported')
				: pushBlocked
					? t('blocked')
					: status?.pushOptIn
						? t('inactiveHere')
						: null;

	return (
		<div id="notification-settings" className="flex min-w-0 flex-col gap-8">
			{loadingStatus && !status && (
				<div role="status" aria-label={t('loading')} className="grid gap-3">
					<Skeleton className="h-28 rounded-4xl" />
					{[0, 1, 2, 3].map((row) => (
						<div key={row} className="flex min-h-16 items-center gap-3.5">
							<Skeleton className="size-13 rounded-2xl" />
							<Skeleton className="h-4 w-32" />
							<Skeleton className="ml-auto h-8 w-16 rounded-full" />
						</div>
					))}
				</div>
			)}
			{!status && error && (
				<LoadErrorBanner
					message={error}
					onRetry={() => void loadStatus()}
					busy={loadingStatus}
					retryLabel={t('reload')}
				/>
			)}
			{status && (
				<>
					<div className="flex flex-col gap-3 rounded-4xl bg-secondary p-5">
						<div className="flex flex-wrap items-center justify-end gap-3">
							<div className="min-w-0 flex-1 basis-[6.3rem]">
								<h2>{t('push')}</h2>
								{pushHint && (
									<p id={PUSH_HINT_ID} className="mt-1 text-meta text-muted-foreground">
										{pushHint}
									</p>
								)}
							</div>
							<Switch
								checked={pushTarget ?? pushActive}
								disabled={
									pending === 'push' ||
									!pushConfigured ||
									((pushBlocked || pushUnsupported) && !pushActive)
								}
								aria-busy={pending === 'push'}
								aria-label={t('push')}
								{...(pushHint ? { 'aria-describedby': PUSH_HINT_ID } : {})}
								onCheckedChange={setPushEnabled}
							/>
						</div>
						{pushActive && (
							<Button
								type="button"
								variant="outline"
								className="self-start"
								onClick={() => void sendTestNotification()}
								aria-busy={pending === 'test'}
								aria-label={pending === 'test' ? t('sendingTestAria') : t('sendTestAria')}
							>
								{pending === 'test' && <Spinner aria-hidden />}
								{t('sendTest')}
							</Button>
						)}
					</div>

					<Group title={t('topics')}>
						<div>
							{NOTIFICATION_PREFERENCES.map(({ key, name, hint, thing }) => {
								const on = key === 'chatLevel' ? status.notifyChatLevel !== 'off' : status[key];
								const hintId = `notification-pref-${key}-hint`;
								return (
									<Row
										key={key}
										className="min-h-17"
										lead={<RowPhoto thing={thing} on={on} />}
										label={t(`prefs.${name}`)}
										detail={
											key === 'chatLevel' ? (
												<ValueSelect
													label={t(`prefs.${name}`)}
													value={status.notifyChatLevel}
													options={CHAT_NOTIFY_LEVELS.map((level) => ({
														value: level,
														label: t(`chatLevel.${level}`),
													}))}
													onChange={(notifyChatLevel) => setPreference({ notifyChatLevel })}
												/>
											) : key === 'notifyChores' && on ? (
												<ValueSelect
													label={`${t('prefs.chores')}, ${t('choreLead.title')}`}
													value={status.choreReminderLeadDays}
													options={CHORE_REMINDER_LEAD_DAYS.map((days) => ({
														value: days,
														label: t(days === 0 ? 'choreLead.sameDay' : 'choreLead.dayBefore'),
													}))}
													onChange={(choreReminderLeadDays) =>
														setPreference({ choreReminderLeadDays })
													}
												/>
											) : (
												hint && <span id={hintId}>{t(`prefHints.${hint}`)}</span>
											)
										}
									>
										{key !== 'chatLevel' && (
											<Switch
												checked={on}
												aria-label={t(`prefs.${name}`)}
												{...(hint ? { 'aria-describedby': hintId } : {})}
												className="ml-auto"
												onCheckedChange={(checked) => setPreference({ [key]: checked })}
											/>
										)}
									</Row>
								);
							})}
						</div>
					</Group>

					<QuietHours
						start={status.quietStartHour}
						end={status.quietEndHour}
						onSave={saveQuietHours}
					/>
				</>
			)}
		</div>
	);
}
