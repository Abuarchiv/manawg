'use client';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Fold } from '@/components/wg/Fold';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SectionHead } from '@/components/wg/SectionHead';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import { formatMoney } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import { RemindButton } from '@/features/expenses/components/debts/RemindButton';
import { expensePicture } from '@/features/expenses/components/ledger/expense-picture';
import { dayLabel } from '@/features/expenses/components/ledger/ledger-days';
import { ReminderDebtRow } from '@/features/expenses/components/reminders/ReminderDebtRow';
import {
	REMINDER_HERO_ID,
	ReminderHero,
	ReminderNothing,
} from '@/features/expenses/components/reminders/ReminderHero';
import { ReminderHistory } from '@/features/expenses/components/reminders/ReminderHistory';
import { reminderKey, useRemindersPage } from '@/features/expenses/hooks/use-reminders-page';
import { type ReminderRow, reminderReason } from '@/features/expenses/reminder-debts';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

/** So few earlier reminders stay in sight. */
const ALWAYS_SHOWN = 3;

export default function RemindersPage() {
	const locale = useLocale() as Locale;
	const t = useTranslations('expenses-debts.page');
	const tDebts = useTranslations('expenses-debts');
	const tRemind = useTranslations('expenses-debts.remind');
	const tPush = useTranslations('push.expenseReminder');
	const message = useMessage();
	const online = useOnlineStatus();
	const {
		wg,
		identity,
		loading,
		refreshing,
		loadErrors,
		expensesLoadFailed,
		remindersLoadFailed,
		load,
		reminders,
		expenses,
		payments,
		setPickedKey,
		memberName,
		rows,
		remindable,
		cooldownFor,
		primaryReminder,
		optedOutIds,
		markOptedOut,
	} = useRemindersPage();
	/** Confirmed by the server, until the reloaded history says the same. */
	const [sentKeys, setSentKeys] = useState<readonly string[]>([]);

	const cooldown = (row: ReminderRow) => cooldownFor(row.debtorId, row.creditorId, row.currency);
	const reminded = (row: ReminderRow) =>
		sentKeys.includes(reminderKey(row)) || !cooldown(row).allowed;
	const amount = (row: ReminderRow) => formatMoney(row.amountCents, row.currency, { locale });

	/** Why this person cannot be reminded right now, or null when they can. */
	function blockedNote(row: ReminderRow): string | null {
		if (optedOutIds.has(row.debtorId)) return tRemind('optedOut');
		const { nextAllowedAt } = cooldown(row);
		if (reminded(row)) {
			return nextAllowedAt
				? tRemind('again', {
						when: message(relativeTimeMessage(nextAllowedAt.toISOString(), Date.now(), locale)),
					})
				: tRemind('sent');
		}
		return null;
	}

	const about = (row: ReminderRow) =>
		tRemind('about', {
			debtor: memberName(row.debtorId),
			amount: amount(row),
			creditorSelf: row.creditorId === identity.memberId ? 'yes' : 'no',
			creditor: memberName(row.creditorId),
		});

	function reminderButton(row: ReminderRow, primary = false) {
		const key = reminderKey(row);
		const debtor = memberName(row.debtorId);
		/** The button is gone or locked after its answer; the focus stays with the same debt. */
		function finish(update: () => void) {
			flushSync(() => {
				// It stays on top: the next person must not slide under the finger that just sent.
				if (primary) setPickedKey(key);
				update();
			});
			const active = document.activeElement;
			if (active === document.body || (active instanceof HTMLButtonElement && active.disabled)) {
				document.getElementById(primary ? REMINDER_HERO_ID : key)?.focus({ preventScroll: true });
			}
		}
		return (
			<RemindButton
				key={key}
				shareCode={wg.shareCode}
				debtorMemberId={row.debtorId}
				creditorMemberId={row.creditorId}
				currency={row.currency}
				currentMemberId={identity.memberId}
				onRejected={(kind) => {
					finish(() => {
						if (kind === 'optedOut') markOptedOut(row.debtorId);
					});
					if (kind === 'cooldown') void load(false);
				}}
				onSent={() => {
					finish(() => setSentKeys((current) => [...current, key]));
					void load(false);
				}}
				primary={primary}
				iconOnly={!primary}
				className={
					primary
						? // With large text the words need the room of the bell.
							'min-h-13 text-base @max-[17rem]:px-2 @max-[17rem]:text-balance @max-[17rem]:[&_svg]:hidden'
						: 'size-[44px]'
				}
				label={about(row)}
				debtorName={debtor}
			/>
		);
	}

	function select(row: ReminderRow) {
		flushSync(() => setPickedKey(reminderKey(row)));
		document.getElementById(REMINDER_HERO_ID)?.focus({ preventScroll: true });
		window.scrollTo({ top: 0 });
	}

	const line = (row: ReminderRow) =>
		tDebts('debtLine', {
			debtorSelf: 'no',
			debtor: memberName(row.debtorId),
			creditorSelf: row.creditorId === identity.memberId ? 'yes' : 'no',
			creditor: memberName(row.creditorId),
		});

	/** What most of the debt is for. */
	const picture = (row: ReminderRow) => {
		const [item] = reminderReason(row, expenses, payments).items;
		return item && expensePicture(item.description, item.category, locale);
	};

	function hero(row: ReminderRow) {
		const creditor = memberName(row.creditorId);
		const sendable = !remindersLoadFailed && !optedOutIds.has(row.debtorId);
		return (
			<ReminderHero
				key={reminderKey(row)}
				face={memberName(row.debtorId)}
				line={line(row)}
				amountCents={row.amountCents}
				currency={row.currency}
				reason={reminderReason(row, expenses, payments)}
				thing={picture(row)}
				reminded={reminded(row)}
				caption={
					sendable && !reminded(row)
						? tRemind('preview', { debtor: memberName(row.debtorId) })
						: blockedNote(row)
				}
				text={
					sendable
						? tPush(row.oldestAge >= 1 ? 'bodyAged' : 'body', {
								creditor,
								amount: amount(row),
								days: row.oldestAge,
							})
						: null
				}
			/>
		);
	}

	const otherRows = remindable.filter((row) => row !== primaryReminder);
	const since = (row: ReminderRow) => {
		if (!row.since) return null;
		if (row.oldestAge < 1) return tDebts('age.today');
		const day = dayLabel(new Date(row.since), new Date(), locale, true);
		if (day.key === 'expenses.history.yesterday') return tDebts('age.yesterday');
		return tDebts('age.since', { day: message(day) });
	};
	// A row that says when it can be reminded again already tells of the last reminder.
	const told = new Set(remindable.filter(reminded).map(reminderKey));
	const earlier = reminders.filter((item) => {
		const key = reminderKey({
			currency: item.currency,
			debtorId: item.debtorMemberId,
			creditorId: item.creditorMemberId,
		});
		return !told.delete(key);
	});
	// Both lists belong together: one message, and trying again loads both.
	const loadError = loadErrors.expenses ?? loadErrors.reminders;

	return (
		<div data-finance-content className="flex w-full min-w-0 flex-col gap-6 px-5 pt-1 pb-6">
			<h1 className="sr-only">{t('title')}</h1>
			<output aria-live="polite" aria-hidden={!refreshing} className="sr-only">
				{t('loading')}
			</output>
			{loadError && (
				<LoadErrorBanner
					message={loadError}
					onRetry={() => void load(true)}
					busy={loading || refreshing}
				/>
			)}
			{loading ? (
				<RemindersSkeleton label={t('openDebtsLoading')} />
			) : primaryReminder ? (
				hero(primaryReminder)
			) : rows.length === 0 ? (
				!expensesLoadFailed && (
					<ReminderNothing thing="piggy" title={t('emptyTitle')} body={t('emptyBody')} />
				)
			) : (
				// Whoever cannot be reminded now has the reason in their row.
				remindable.length === 0 &&
				!remindersLoadFailed && (
					<ReminderNothing thing="coffee" title={t('nobodyTitle')} body={t('nobodyBody')} />
				)
			)}
			{!loading && otherRows.length > 0 && (
				<section aria-labelledby="reminders-open" className="flex flex-col gap-2">
					<SectionHead id="reminders-open">
						{primaryReminder ? t('moreDebts') : t('openDebts')}
					</SectionHead>
					<ul className="-mx-5 flex flex-col">
						{otherRows.map((row) => {
							const note = blockedNote(row);
							return (
								<ReminderDebtRow
									key={reminderKey(row)}
									id={reminderKey(row)}
									debtor={memberName(row.debtorId)}
									line={line(row)}
									amount={amount(row)}
									note={note ?? since(row)}
									action={note || remindersLoadFailed || !online ? undefined : reminderButton(row)}
									reminded={reminded(row)}
									onSelect={() => select(row)}
								/>
							);
						})}
					</ul>
				</section>
			)}
			{!loading && earlier.length > 0 && (
				<Fold
					title={t('recent')}
					aside={String(earlier.length)}
					folds={earlier.length > ALWAYS_SHOWN}
				>
					<ReminderHistory
						items={earlier}
						memberName={memberName}
						currentMemberId={identity.memberId}
					/>
				</Fold>
			)}
			{primaryReminder && !remindersLoadFailed && !blockedNote(primaryReminder) && (
				<ThumbAction bar>
					{/* The toast above it already says what went wrong. */}
					<div className="@container [&_[data-slot=alert]]:hidden">
						{online ? (
							reminderButton(primaryReminder, true)
						) : (
							<Button
								type="button"
								disabled
								className="h-auto min-h-13 w-full flex-col gap-0 py-2 text-base whitespace-normal disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100"
							>
								{about(primaryReminder)}
								<span className="text-meta font-medium">{tRemind('needsInternet')}</span>
							</Button>
						)}
					</div>
				</ThumbAction>
			)}
		</div>
	);
}

function RemindersSkeleton({ label }: { label: string }) {
	return (
		<output aria-busy="true" aria-label={label} className="flex flex-col gap-6">
			<Skeleton className="h-[25rem] rounded-3xl" />
			<span className="flex flex-col gap-5">
				{['r1', 'r2'].map((key) => (
					<span key={key} className="flex items-center gap-3.5">
						<Skeleton className="size-14 shrink-0 rounded-full" />
						<Skeleton className="h-10 flex-1" />
					</span>
				))}
			</span>
		</output>
	);
}
