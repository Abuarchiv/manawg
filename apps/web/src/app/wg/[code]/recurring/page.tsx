'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { ActionNoticeBanner } from '@/components/wg/ActionNoticeBanner';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { StageSheet } from '@/components/wg/Stage';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { MissingPeople } from '@/features/expenses/components/recurring/MissingPeople';
import { RecurringDetailSheet } from '@/features/expenses/components/recurring/RecurringDetailSheet';
import { RecurringFormSheet } from '@/features/expenses/components/recurring/RecurringFormSheet';
import { RecurringList } from '@/features/expenses/components/recurring/RecurringList';
import { RecurringStage } from '@/features/expenses/components/recurring/RecurringStage';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { useRecurringPage } from '@/features/expenses/hooks/use-recurring-page';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';
import { whenOnline } from '@/shared/lib/when-online';

// Reads the whole expense history, so it loads after the page. Without its chunk there is no row.
const RecurringSuggestion = dynamic(
	whenOnline(() =>
		import('@/features/expenses/components/recurring/RecurringSuggestion')
			.then((module) => module.RecurringSuggestion)
			.catch(() => () => null),
	),
	{ ssr: false },
);

export default function RecurringPage() {
	const {
		identity,
		memberOptions,
		recurringExpenses,
		loading,
		refreshing,
		loadError,
		load,
		notice,
		setNotice,
		showCreate,
		setShowCreate,
		editing,
		setEditing,
		submitting,
		pendingId,
		deleteCandidate,
		setDeleteCandidate,
		handleCreate,
		handleEdit,
		handleTogglePause,
		handleDelete,
		monthly,
	} = useRecurringPage();
	const t = useTranslations('expenses-recurring');
	const tCommon = useTranslations('common');
	const titleRef = useRef<HTMLHeadingElement>(null);
	const listRef = useRef<HTMLDivElement>(null);
	const deletedRef = useRef(false);
	// A link from the activity page names the entry whose sheet should be open.
	const [openId, setOpenId] = useState<string | null>(useSearchParams().get('highlight'));
	const opened = recurringExpenses.find((item) => item.id === openId);
	// The sheet shows what the server has: the list is ahead of it while a change is being saved. It
	// also keeps the entry until its closing animation is over.
	const lastOpenedRef = useRef<RecurringExpense | undefined>(undefined);
	const saving = submitting || pendingId === openId;
	if (opened && (!saving || lastOpenedRef.current?.id !== openId)) lastOpenedRef.current = opened;
	const shown = lastOpenedRef.current;

	const openDetails = (item: RecurringExpense) => {
		setNotice(null);
		setOpenId(item.id);
	};

	const [suggestion, setSuggestion] = useState<string | RecurringFormValues>('');
	const openCreate = (start: string | RecurringFormValues) => {
		setNotice(null);
		setSuggestion(start);
		setShowCreate(true);
	};

	const active = recurringExpenses.filter((item) => item.pausedAt === null);
	const paused = recurringExpenses.filter((item) => item.pausedAt !== null);
	const failed = Boolean(loadError) && recurringExpenses.length === 0;
	const saveError = notice?.tone === 'error' ? notice.message : null;

	return (
		<div
			data-finance-content
			className="mx-auto flex w-full min-w-0 max-w-[var(--app-frame-width)] flex-col"
		>
			{/* The active tab already names the page; title and counter stay for screen readers. */}
			<header className="sr-only">
				<h1 ref={titleRef} tabIndex={-1}>
					{t('page.title')}
				</h1>
				<p aria-live="polite">
					{loading
						? ''
						: t('page.counter', { active: active.length, total: recurringExpenses.length })}
				</p>
				<output aria-live="polite" aria-hidden={!refreshing}>
					{tCommon('loading')}
				</output>
			</header>
			<StageSheet>
				{(loading || recurringExpenses.length > 0) && (
					<RecurringStage monthly={monthly} loading={loading} failed={failed} />
				)}
				{loadError && (
					<LoadErrorBanner
						message={loadError}
						onRetry={() => void load(true)}
						busy={loading || refreshing}
						retryLabel={{ key: 'expenses-recurring.page.loadError.retry' }}
					/>
				)}
				{notice && <ActionNoticeBanner notice={notice} />}
				<MissingPeople
					templates={recurringExpenses}
					onChanged={() => void load(false)}
					onEdit={openDetails}
				/>
				{/* Without the templates it could offer one that exists. */}
				{!loading && !failed && (
					<RecurringSuggestion
						templates={recurringExpenses}
						onPick={openCreate}
						// The heading stays put; focusing the list would scroll the page to it.
						onDismiss={() => titleRef.current?.focus({ preventScroll: true })}
					/>
				)}
				{loading ? (
					<RecurringSkeleton />
				) : (
					!failed && (
						<RecurringList
							active={active}
							paused={paused}
							members={memberOptions}
							memberId={identity.memberId}
							pendingId={pendingId}
							listRef={listRef}
							onOpen={openDetails}
							onTogglePause={(item) => void handleTogglePause(item)}
							onSuggest={openCreate}
						/>
					)
				)}
			</StageSheet>
			<RecurringFormSheet
				open={showCreate}
				suggestion={suggestion}
				members={memberOptions}
				defaultPaidByMemberId={identity.memberId}
				submitting={submitting}
				saveError={saveError}
				onClose={() => {
					setShowCreate(false);
					setNotice(null);
				}}
				onSubmit={(values) => void handleCreate(values)}
			/>
			{shown && (
				<RecurringDetailSheet
					open={opened !== undefined}
					recurringExpense={shown}
					members={memberOptions}
					pending={pendingId === shown.id}
					onClose={() => setOpenId(null)}
					onEdit={() => {
						setNotice(null);
						setEditing(shown);
					}}
					onTogglePause={() => void handleTogglePause(shown)}
					onDelete={() => setDeleteCandidate(shown)}
				>
					<RecurringFormSheet
						open={editing !== null}
						recurringExpense={editing ?? shown}
						members={memberOptions}
						defaultPaidByMemberId={shown.paidByMemberId}
						submitting={submitting}
						saveError={saveError}
						onClose={() => {
							setEditing(null);
							setNotice(null);
						}}
						onSubmit={(values) => void handleEdit(values)}
					/>
					<AlertDialog
						open={deleteCandidate !== null}
						onOpenChange={(open) => {
							if (!open) setDeleteCandidate(null);
						}}
					>
						<AlertDialogContent
							finalFocus={() => {
								// The deleted row and its trigger are gone: focus stays in the list instead of falling to <body>.
								if (!deletedRef.current) return true;
								deletedRef.current = false;
								return listRef.current;
							}}
						>
							<AlertDialogHeader>
								<AlertDialogTitle>{t('deleteDialog.title')}</AlertDialogTitle>
								<AlertDialogDescription>
									{t('deleteDialog.description', {
										description: deleteCandidate?.description ?? '',
									})}
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel className="min-h-11">
									{t('deleteDialog.cancel')}
								</AlertDialogCancel>
								<AlertDialogAction
									variant="destructive"
									className="min-h-11"
									disabled={pendingId !== null}
									onClick={() => {
										if (deleteCandidate) {
											deletedRef.current = true;
											void handleDelete(deleteCandidate);
										}
										setDeleteCandidate(null);
										setOpenId(null);
									}}
								>
									{t('deleteDialog.confirm')}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</RecurringDetailSheet>
			)}
			<ThumbAction>
				<Button type="button" onClick={() => openCreate('')}>
					<PlusIcon aria-hidden />
					{t('page.add')}
				</Button>
			</ThumbAction>
		</div>
	);
}

function RecurringSkeleton() {
	const t = useTranslations('expenses-recurring');
	return (
		<output aria-label={t('page.skeletonLabel')} className="flex flex-col gap-2">
			<Skeleton className="h-6 w-44" />
			{['s1', 's2', 's3', 's4'].map((key) => (
				<span key={key} className="flex min-h-13 items-center gap-3">
					<Skeleton className="h-[57px] w-[53px] rounded-lg" />
					<span className="flex flex-1 flex-col gap-1.5">
						<Skeleton className="h-4 w-1/2" />
						<Skeleton className="h-3.5 w-1/3" />
					</span>
					<Skeleton className="h-4 w-16" />
				</span>
			))}
		</output>
	);
}
