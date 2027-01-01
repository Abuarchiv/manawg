'use client';
import dynamic from 'next/dynamic';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { PlusIcon, ReloadIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { ActionNoticeBanner } from '@/components/wg/ActionNoticeBanner';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { PlaceStrip } from '@/components/wg/PlaceStrip';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import { formatMoney } from '@/core/utils/money';
import { MoneyOverview } from '@/features/expenses/components/debts/MoneyOverview';
import {
	MoneyStageLoading,
	MoneyStageMessage,
} from '@/features/expenses/components/debts/MoneyStage';
import { DraftRow } from '@/features/expenses/components/ledger/DraftRow';
import { EmptyLedger } from '@/features/expenses/components/ledger/EmptyLedger';
import { ExpenseHistory } from '@/features/expenses/components/ledger/ExpenseHistory';
import { LedgerSkeleton } from '@/features/expenses/components/ledger/LedgerSkeleton';
import { recordedPayments } from '@/features/expenses/components/ledger/ledger-days';
import { meFirst } from '@/features/expenses/components/ledger/people-order';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { useExpensesPage } from '@/features/expenses/hooks/use-expenses-page';
import { monthlyLoad } from '@/features/expenses/monthly-load';
import type { Locale } from '@/shared/i18n/locale';
import { haptic } from '@/shared/lib/haptics';
import { useDismissOnBack } from '@/shared/lib/use-dismiss-on-back';
import { useNewParam } from '@/shared/lib/use-new-param';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';
import { expenseThing } from '@/shared/things';

function ExpenseFormLoading() {
	const t = useTranslations('expenses');
	const online = useOnlineStatus();
	// Without a connection the form may not come for long, and this covers the way out.
	if (!online) return null;
	return (
		// Out of flow so the background does not jump; the real sheet replaces it in place.
		<output className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-popover text-sm text-popover-foreground">
			<Spinner aria-hidden className="size-6" />
			{t('page.formLoading')}
		</output>
	);
}

const loadExpenseForm = () =>
	import('@/features/expenses/components/ledger/ExpenseFormSection').then(
		(module) => module.ExpenseFormSection,
	);

const ExpenseFormSection = dynamic(whenOnline(loadExpenseForm), {
	ssr: false,
	loading: ExpenseFormLoading,
});

/** Only there while a fixed cost leaves someone out. */
const MissingPeople = dynamic(
	whenOnline(() =>
		import('@/features/expenses/components/recurring/MissingPeople').then(
			(module) => module.MissingPeople,
		),
	),
	{ ssr: false },
);

/** Only there when a link opens one template. */
const RecurringExpensesSection = dynamic(
	whenOnline(() =>
		import('@/features/expenses/components/ledger/RecurringExpensesSection').then(
			(module) => module.RecurringExpensesSection,
		),
	),
	{ ssr: false },
);
const loadPayments = () =>
	import('@/features/expenses/components/debts/PaymentsSheet').then(
		(module) => module.PaymentsSheet,
	);
const PaymentsSheet = dynamic(whenOnline(loadPayments), { ssr: false });

export default function ExpensesPage() {
	usePreload(loadExpenseForm);
	usePreload(loadPayments);
	const t = useTranslations('expenses');
	const tCommon = useTranslations('common');
	const format = useFormatter();
	const locale = useLocale() as Locale;
	const page = useExpensesPage();
	const { wg, members, identity, isAdmin, data, form, support, recurring, submit, notify } = page;
	const { expenses, recurringExpenses, initialLoading, refreshing, loadError } = data;
	const { showForm, setShowForm } = form;
	const memberIds = members.map((member) => member.id);
	// The form stays mounted after closing until the exit animation finishes; every open starts fresh.
	const [formSession, setFormSession] = useState({ mounted: showForm, key: 0 });
	const [previousShowForm, setPreviousShowForm] = useState(showForm);
	if (showForm !== previousShowForm) {
		setPreviousShowForm(showForm);
		if (showForm) {
			setFormSession((session) => ({ mounted: true, key: session.key + 1 }));
			// What the page last reported has nothing to do with this form.
			notify.error(null);
		}
	}

	const [searching, setSearching] = useState(false);
	// An active filter keeps its controls, or the list could stay empty with no way back.
	const filtering =
		searching || page.query !== '' || page.scope !== 'all' || page.category !== null;
	const scrollBeforeSearch = useRef(0);
	/** The search takes over the page; closing it returns to where the ledger was. */
	function onSearch(open: boolean): void {
		if (open) scrollBeforeSearch.current = window.scrollY;
		// At once, so that the field gets the focus (and the phone its keyboard) within the tap.
		flushSync(() => {
			setSearching(open);
			if (open) return;
			page.setQuery('');
			page.setScope('all');
			page.setCategory(null);
		});
		window.scrollTo(0, open ? 0 : scrollBeforeSearch.current);
	}
	// Back leads out of the search first, not off the page.
	const searchActions = useRef({ close: () => {} });
	searchActions.current.close = () => onSearch(false);
	useDismissOnBack(searching, searchActions);

	const [paymentsOpen, setPaymentsOpen] = useState(false);
	const payments = recordedPayments(data.payments);
	useNewParam((panel) => setPaymentsOpen(panel === 'payments'), 'panel', payments.length > 0);
	const empty = expenses.length === 0 && payments.length === 0;
	const severalMembers = page.memberBalances.filter((member) => member.active).length > 2;
	const fixedCosts = [...monthlyLoad(recurringExpenses, identity.memberId)].map(
		([currency, { totalCents }]) => formatMoney(Math.round(totalCents), currency, { locale }),
	);
	const fixedThings = [
		...new Set(
			recurringExpenses.length > 0
				? recurringExpenses.map((item) => expenseThing(item.description, locale))
				: (['router', 'bulb'] as const),
		),
	].slice(0, 2);
	const statementHref = `${page.wgBaseHref}/statement`;

	function openForm(category?: ExpenseCategory): void {
		haptic('light');
		form.startNew();
		if (category) form.setCategory(category);
	}

	function onMoneyMoved(message?: string): void {
		if (message) notify.success(message);
		void data.load(false);
	}

	const draft = form.draftKept && !showForm && (
		<DraftRow
			description={form.description}
			category={form.category}
			amountText={form.amountStr}
			currency={page.formCurrency}
			onOpen={() => {
				haptic('light');
				setShowForm(true);
			}}
		/>
	);

	const loadBusy = initialLoading || refreshing;
	let stage: ReactNode;
	if (page.showSkeleton) stage = <MoneyStageLoading label={t('page.loading')} />;
	else if (empty && loadError) {
		stage = (
			<MoneyStageMessage thing="router" title={t('page.notLoaded')} failed>
				<Button
					type="button"
					// Not `disabled`: that would drop the keyboard focus while it loads.
					aria-disabled={loadBusy}
					onClick={loadBusy ? undefined : () => void data.load(true)}
					className="aria-disabled:opacity-60"
				>
					{loadBusy ? <Spinner aria-hidden /> : <ReloadIcon data-icon="inline-start" aria-hidden />}
					{t('page.reload')}
				</Button>
			</MoneyStageMessage>
		);
	} else if (empty) {
		stage = <MoneyStageMessage title={t('history.emptyTitle')} body={t('history.emptyBody')} />;
	} else if (page.directDebts.length === 0 && members.filter(({ active }) => active).length < 2) {
		// Whoever lives alone in the flat has nobody to be even with.
		stage = false;
	}

	return (
		<div
			data-finance-content
			className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col"
		>
			{/* The app header already shows the title; it and the count stay for screen readers. */}
			<header className="sr-only">
				<h1>{t('page.title')}</h1>
				<p aria-live="polite" aria-atomic="true">
					{initialLoading ? '' : t('page.entryCount', { count: expenses.length })}
				</p>
			</header>
			{formSession.mounted && (
				<ExpenseFormSection
					key={formSession.key}
					open={showForm}
					form={form}
					title={page.formTitle}
					notice={page.actionNotice}
					shareCode={wg.shareCode}
					currency={page.formCurrency}
					changedSettledShares={page.changedSettledShares}
					previewSplits={page.splitPreview?.ok ? page.splitPreview.splits : null}
					expenses={expenses}
					saving={page.saving}
					people={{
						members,
						payerOptions: page.selectablePayers,
						splitCandidates: meFirst(
							page.selectableSplitMembers,
							(member) => member.id,
							memberIds,
							identity.memberId,
						),
						identityMemberId: identity.memberId,
					}}
					validation={{
						fieldErrors: support.fieldErrors,
						attempt: support.validationAttempt,
						onClear: support.clearFieldError,
					}}
					handlers={{
						onExited: () => setFormSession((session) => ({ ...session, mounted: false })),
						onReplacePrefill: () => {
							page.clearPendingCreateRequests();
							form.acceptPendingPrefill();
						},
						onReloadServerVersion: () => void page.resolveConflict('server'),
						onKeepDraft: () => void page.resolveConflict('draft'),
						onSaveRecurringTemplate: () => void recurring.saveRecurringTemplate(),
						onKeep: () => {
							form.keepDraft();
							notify.error(null);
						},
						onDiscard: () => {
							page.clearPendingCreateRequests();
							form.resetForm();
							setShowForm(false);
							notify.error(null);
						},
						onClearDraft: () => {
							page.clearPendingCreateRequests();
							form.resetForm();
						},
						onSubmit: () => {
							haptic('medium');
							if (page.isEditingQueuedRecurring) void recurring.saveRecurringTemplate();
							else void submit.submit();
						},
					}}
				/>
			)}
			<MoneyOverview
				directDebts={page.directDebts}
				summary={page.settlementSummary}
				balances={page.memberBalances}
				expenses={expenses}
				shareCode={wg.shareCode}
				currentMemberId={identity.memberId}
				statementHref={statementHref}
				remindersHref={`${page.wgBaseHref}/reminders`}
				severalMembers={severalMembers}
				onSettled={onMoneyMoved}
				stage={stage}
				hidden={filtering}
				lead={
					<>
						{page.actionNotice && !showForm && <ActionNoticeBanner notice={page.actionNotice} />}
						{/* Screen readers only: a visible notice would flash on every poll. */}
						<output aria-live="polite" aria-hidden={!refreshing} className="sr-only">
							{refreshing ? tCommon('loading') : ''}
						</output>
						{loadError && !empty && (
							<LoadErrorBanner
								message={loadError}
								onRetry={() => void data.load(true)}
								busy={loadBusy}
								retryLabel={t('page.reload')}
							/>
						)}
					</>
				}
			>
				{/* Recurring expenses live in their own tab; shown here only when a link opens a specific template. */}
				{(page.recurringFilterActive || (page.recurringId && recurringExpenses.length > 0)) && (
					<RecurringExpensesSection
						recurringExpenses={recurringExpenses}
						recurringFilterActive={page.recurringFilterActive}
						wgBaseHref={page.wgBaseHref}
						shareCode={wg.shareCode}
						hiddenRecurringCount={page.hiddenRecurringCount}
						visibleRecurringExpenses={page.visibleRecurringExpenses}
						recurringId={page.recurringId}
						recurringActionPending={
							recurring.creatingRecurringId !== null || recurring.savingRecurringTemplate
						}
						creatingRecurringId={recurring.creatingRecurringId}
						isPending={page.pending.isPending}
						memberName={page.memberName}
						currentMemberId={identity.memberId}
						isAdmin={isAdmin}
						onCreateFromTemplate={(item) => void recurring.createFromRecurringTemplate(item)}
						onEditTemplate={form.startRecurringEdit}
						onDeleteTemplate={(item) => void recurring.deleteRecurringTemplate(item)}
						onPrepareNewExpense={() => setShowForm(true)}
					/>
				)}
				{!filtering && (
					<MissingPeople templates={recurringExpenses} onChanged={() => void data.load(false)} />
				)}
				{!filtering && !page.showSkeleton && !(empty && loadError) && (
					<PlaceStrip
						href={`${page.wgBaseHref}/recurring`}
						title={t('fixedCosts.title')}
						detail={
							fixedCosts.length > 0
								? t('fixedCosts.monthly', { amount: format.list(fixedCosts) })
								: t('fixedCosts.empty')
						}
					>
						{fixedThings.map((thing) => (
							<ThingPhoto key={thing} thing={thing} box={68} />
						))}
					</PlaceStrip>
				)}
				{page.showSkeleton && <LedgerSkeleton />}
				{!empty && (
					<ExpenseHistory
						expenses={expenses}
						shownCount={page.shownExpenseCount}
						scope={page.scope}
						onScopeChange={page.setScope}
						category={page.category}
						onCategoryChange={page.setCategory}
						query={page.query}
						onQueryChange={page.setQuery}
						filtering={filtering}
						onSearch={onSearch}
						months={page.months}
						hiddenCount={page.hiddenExpenseCount}
						onShowMore={page.showMoreExpenses}
						wgBaseHref={page.wgBaseHref}
						highlightedId={page.highlightedId}
						currentMemberId={identity.memberId}
						pendingIds={page.pending.pendingIds}
						waitingEditIds={page.waitingEditIds}
						offsetShares={page.offsetShares}
						payments={payments}
						draft={expenses.length > 0 && draft}
						memberIds={memberIds}
						memberName={page.stable.memberName}
						onDelete={page.stable.deleteExpense}
						onEdit={page.stable.edit}
						onToggleSettle={page.stable.toggleSettle}
						onOpenPayments={payments.length > 0 ? () => setPaymentsOpen(true) : undefined}
					/>
				)}
				{expenses.length === 0 && !page.showSkeleton && !loadError && (
					<EmptyLedger importHref={`${page.wgBaseHref}/import`} draft={draft} onAdd={openForm} />
				)}
			</MoneyOverview>
			<PaymentsSheet
				payments={payments}
				open={paymentsOpen}
				onOpenChange={setPaymentsOpen}
				currentMemberId={identity.memberId}
				shareCode={wg.shareCode}
				memberName={page.memberName}
				onVoided={onMoneyMoved}
			/>
			<ThumbAction>
				<Button type="button" className="min-h-11 w-full" onClick={() => openForm()}>
					<PlusIcon data-icon="inline-start" aria-hidden />
					{t('page.add')}
				</Button>
			</ThumbAction>
		</div>
	);
}
