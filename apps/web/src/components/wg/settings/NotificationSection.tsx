'use client';

import { useTranslations } from 'next-intl';
import { Switch } from '@/components/animate-ui/components/base/switch';
import { InstallButton } from '@/components/app/InstallButton';
import { Button } from '@/components/ui/button';
import { BellOffIcon, ChevronDownIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Fold } from '@/components/wg/Fold';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { QuietHours } from '@/components/wg/settings/QuietHours';
import { Group, Row, TopicPhoto } from '@/components/wg/settings/rows';
import {
	CHAT_NOTIFY_LEVELS,
	CHORE_REMINDER_LEAD_DAYS,
} from '@/core/notifications/notification-preferences';
import { cn } from '@/shared/lib/cn';
import { isAppInstalled, isIosLikeDevice } from '@/shared/lib/pwa-install';
import type { Thing } from '@/shared/things';
import {
	NOTIFICATION_PREFERENCES,
	type NotificationPreference,
	useNotificationSettings,
} from './use-notification-settings';

const PUSH_HINT_ID = 'notification-push-hint';

/** The statement comes by mail and needs no device with push, so it stands apart. */
const PUSH_TOPICS = NOTIFICATION_PREFERENCES.filter(({ key }) => key !== 'notifyStatementEmail');
const MAIL_TOPICS = NOTIFICATION_PREFERENCES.filter(({ key }) => key === 'notifyStatementEmail');

/** The thing a row is about: in colour while it may ring, grey while it is off. */
function RowPhoto({ thing, on }: { thing: Thing | null; on: boolean }) {
	return (
		<span
			aria-hidden
			className={cn(
				'flex size-10 shrink-0 items-center justify-center transition-[filter,opacity] duration-300',
				!on && 'opacity-45 grayscale',
			)}
		>
			<TopicPhoto thing={thing} box={40} />
		</span>
	);
}

/** A choice as the second line of its row, with the arrow of a value that can be changed. The native picker lies over it, a full 44 px high. */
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
		<span className="relative mt-0.5 inline-flex max-w-full items-center gap-1 rounded-lg font-medium text-foreground has-[select:focus-visible]:ring-3 has-[select:focus-visible]:ring-ring">
			<span aria-hidden>{options.find((option) => option.value === value)?.label}</span>
			<ChevronDownIcon
				aria-hidden
				className="size-3.5 shrink-0 text-muted-foreground"
				strokeWidth={2.5}
			/>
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
	const profile = useTranslations('settings.profile');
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
	// Why this device cannot get push at all. Then there is nothing to switch on here.
	const obstacle =
		status?.pushConfigured === false
			? 'notConfigured'
			: pushActive
				? null
				: pushUnsupported
					? isIosLikeDevice(navigator) && !isAppInstalled()
						? 'notInstalled'
						: 'unsupported'
					: pushBlocked
						? 'blocked'
						: null;

	function preferenceRow({ key, name, hint, thing }: NotificationPreference) {
		if (!status) return null;
		const on = key === 'chatLevel' ? status.notifyChatLevel !== 'off' : status[key];
		const hintId = `notification-pref-${key}-hint`;
		return (
			<Row
				key={key}
				className="min-h-13"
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
							onChange={(choreReminderLeadDays) => setPreference({ choreReminderLeadDays })}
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
	}

	const topics = <div>{PUSH_TOPICS.map(preferenceRow)}</div>;
	const quietHours = status && (
		<QuietHours start={status.quietStartHour} end={status.quietEndHour} onSave={saveQuietHours} />
	);

	return (
		<div id="notification-settings" className="flex min-w-0 flex-col gap-6">
			{loadingStatus && !status && (
				<div role="status" aria-label={t('loading')} className="grid gap-3">
					<Skeleton className="h-6 w-48" />
					{[0, 1, 2, 3].map((row) => (
						<div key={row} className="flex min-h-12 items-center gap-3">
							<Skeleton className="size-10 rounded-2xl" />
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
					<Group
						title={t('push')}
						hint={
							!pushActive && (
								<span id={PUSH_HINT_ID}>{t(obstacle ? `reasons.${obstacle}` : 'notHere')}</span>
							)
						}
						action={
							obstacle ? (
								<BellOffIcon className="size-7 shrink-0 text-muted-foreground" aria-hidden />
							) : (
								<Switch
									checked={pushTarget ?? pushActive}
									disabled={pending === 'push'}
									aria-busy={pending === 'push'}
									aria-label={t('push')}
									{...(!pushActive && { 'aria-describedby': PUSH_HINT_ID })}
									onCheckedChange={setPushEnabled}
								/>
							)
						}
					>
						{obstacle === 'notInstalled' && (
							<InstallButton label={profile('install')} className="self-start" />
						)}
						{pushActive && !obstacle && (
							<Button
								type="button"
								variant="secondary"
								className="self-start"
								onClick={() => void sendTestNotification()}
								aria-busy={pending === 'test'}
								aria-label={pending === 'test' ? t('sendingTestAria') : t('sendTestAria')}
							>
								{pending === 'test' && <Spinner aria-hidden />}
								{t('sendTest')}
							</Button>
						)}
					</Group>

					{/* They do nothing on a device that cannot get push, only on the others. */}
					{obstacle ? (
						<Fold title={t('topicsAndQuiet')}>
							<p className="text-meta text-balance text-muted-foreground">{t('topicsHint')}</p>
							{topics}
							<div className="pt-6">{quietHours}</div>
						</Fold>
					) : (
						<>
							<Group title={t('topics')} hint={!pushActive && t('topicsHint')}>
								{topics}
							</Group>
							{quietHours}
						</>
					)}

					<Group title={t('byMail')}>{MAIL_TOPICS.map(preferenceRow)}</Group>
				</>
			)}
		</div>
	);
}
