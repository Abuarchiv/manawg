'use client';

import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { isRateLimited } from '@/core/http/error-codes';
import { apiFetch } from '@/core/infra/api-client';
import { formatMoney } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

/** One open debt of the member being moved out, from their own perspective. */
interface OpenBalanceDto {
	member_id: string;
	name: string | null;
	amount_cents: number;
	currency: string;
	direction: 'owes' | 'owed';
}

/** A debt as the money page works it out. */
export interface OpenDebt {
	fromId: string;
	fromName: string;
	toId: string;
	toName: string;
	cents: number;
	currency: string;
}

/** From whose view the sentence about a debt is told: yours, or that of someone looking on. */
export function debtSide({ fromId, toId }: Pick<OpenDebt, 'fromId' | 'toId'>, viewerId: string) {
	return fromId === viewerId ? 'youOwe' : toId === viewerId ? 'owesYou' : 'others';
}

interface MemberDeactivateResponse {
	member: { id: string; name: string; active: boolean };
}

interface OpenBalancesResponse {
	member: { id: string; name: string; active: boolean };
	openBalances: OpenBalanceDto[];
	/** The member gets a final overview by mail after moving out. */
	finalMail: boolean;
}

/** What the dialog reads of a fixed cost. */
interface FixedCostDto {
	description: string;
	paidByMemberId: string;
	pausedAt: string | null;
	splits: { debtorMemberId: string }[];
}

interface MemberDeactivateDialogProps {
	/** Already URL-encoded WG share code. */
	encodedShareCode: string;
	member: { id: string; name: string };
	/** Identity of the device performing the action (for the member-id header). */
	viewerMemberId: string;
	/** Use the same balance review for a member leaving their own WG. */
	selfLeave?: boolean | undefined;
	/** Everything open in the flat; without it the dialog lists what the server knows about the member. */
	debts?: readonly OpenDebt[] | null | undefined;
	onClose: () => void;
	onDeactivated: (name: string) => void;
}

/**
 * Confirmation dialog for marking a member as moved out ("Auszug").
 *
 * On open it fetches the member's open balances and lists them as a warning, and names the fixed
 * costs that pause once somebody in them is gone and the chores nobody is on then.
 * Open balances warn but never block the move-out; moving out is reversible,
 * so it is not treated as destructive.
 */
export function MemberDeactivateDialog({
	encodedShareCode,
	member,
	viewerMemberId,
	selfLeave = false,
	debts,
	onClose,
	onDeactivated,
}: MemberDeactivateDialogProps) {
	const t = useTranslations('settings.deactivate');
	const tSettings = useTranslations('settings');
	const tCommon = useTranslations('common.errors');
	const tPerson = useTranslations('common');
	const tFixedCosts = useTranslations('expenses-recurring.row');
	const tChores = useTranslations('chores.row');
	const mode = selfLeave ? 'leave' : 'moveOut';
	const message = useMessage();
	const locale = useLocale() as Locale;
	const format = useFormatter();
	// Copy that only varies by `mode` has no typed placeholders, so it goes through `Message`.
	const byMode = (key: 'adminRequired' | 'saveFailed' | 'loadFailed' | 'confirm'): string =>
		message({ key: `settings.deactivate.${key}`, values: { mode } });
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState(false);
	const [openBalances, setOpenBalances] = useState<OpenBalanceDto[]>([]);
	const [finalMail, setFinalMail] = useState(false);
	const [fixedCosts, setFixedCosts] = useState<string[]>([]);
	const [freedChores, setFreedChores] = useState<string[]>([]);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const submittingRef = useRef(false);

	// Load the open balances once per opened member.
	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setLoadError(false);
		async function loadOpenBalances(): Promise<void> {
			const [res, recurring, plan] = await Promise.all([
				apiFetch<OpenBalancesResponse>(`/api/wg/${encodedShareCode}/members/${member.id}`, {
					memberId: viewerMemberId,
				}),
				apiFetch<{ recurringExpenses: FixedCostDto[] }>(
					`/api/wg/${encodedShareCode}/recurring-expenses`,
					{ memberId: viewerMemberId },
				),
				apiFetch<{ chores: { title: string; assignedMemberId: string | null }[] }>(
					`/api/wg/${encodedShareCode}/chores`,
					{ memberId: viewerMemberId },
				),
			]);
			if (cancelled) return;
			setFixedCosts(
				recurring.ok
					? recurring.data.recurringExpenses
							.filter(
								({ pausedAt, paidByMemberId, splits }) =>
									pausedAt === null &&
									[paidByMemberId, ...splits.map((split) => split.debtorMemberId)].includes(
										member.id,
									),
							)
							.map(({ description }) => description)
					: [],
			);
			setFreedChores(
				plan.ok
					? plan.data.chores
							.filter(({ assignedMemberId }) => assignedMemberId === member.id)
							.map(({ title }) => title)
					: [],
			);
			if (res.ok) {
				setOpenBalances(res.data.openBalances);
				setFinalMail(res.data.finalMail);
			} else {
				setLoadError(true);
			}
			setLoading(false);
		}
		void loadOpenBalances();
		return () => {
			cancelled = true;
		};
	}, [encodedShareCode, member.id, viewerMemberId]);

	async function handleConfirm(): Promise<void> {
		if (submittingRef.current) return;
		submittingRef.current = true;
		setSubmitting(true);
		setSubmitError(null);
		const res = await apiFetch<MemberDeactivateResponse>(
			`/api/wg/${encodedShareCode}/members/${member.id}`,
			{
				method: 'PATCH',
				memberId: viewerMemberId,
				body: JSON.stringify({ active: false }),
			},
		);
		if (res.ok) {
			onDeactivated(res.data.member.name);
			onClose();
			return;
		}
		if (res.error === 'admin_required') {
			setSubmitError(byMode('adminRequired'));
			submittingRef.current = false;
			setSubmitting(false);
			return;
		}
		setSubmitError(
			isRateLimited(res.error, res.status) ? tCommon('rateLimited') : byMode('saveFailed'),
		);
		submittingRef.current = false;
		setSubmitting(false);
	}

	const open: OpenDebt[] = debts
		? debts.filter(({ fromId, toId }) => fromId === member.id || toId === member.id)
		: openBalances.map((balance) => {
				const other = balance.name ?? tPerson('unknownPerson');
				const owes = balance.direction === 'owes';
				return {
					fromId: owes ? member.id : balance.member_id,
					fromName: owes ? member.name : other,
					toId: owes ? balance.member_id : member.id,
					toName: owes ? other : member.name,
					cents: balance.amount_cents,
					currency: balance.currency,
				};
			});

	return (
		<AlertDialog
			open
			onOpenChange={(open) => {
				if (!open && !submitting) onClose();
			}}
		>
			<AlertDialogContent size="default">
				<AlertDialogHeader>
					<MemberAvatar name={member.name} size={56} className="mb-2" />
					<AlertDialogTitle>{t('title', { mode, name: member.name })}</AlertDialogTitle>
					<AlertDialogDescription>
						{t('description', { mode, name: member.name })}
					</AlertDialogDescription>
				</AlertDialogHeader>

				<div className="grid gap-2">
					{loading ? (
						<p className="text-muted-foreground flex min-h-11 items-center gap-2 text-meta">
							<Spinner aria-hidden />
							{t('checking')}
						</p>
					) : loadError ? (
						<Alert>
							<AlertDescription>{byMode('loadFailed')}</AlertDescription>
						</Alert>
					) : open.length === 0 ? (
						<p className="text-muted-foreground text-meta">{t('none')}</p>
					) : (
						<>
							<h3>{t('remain')}</h3>
							<ul>
								{open.map(({ fromId, fromName, toId, toName, cents, currency }) => (
									<li
										key={`${currency}-${fromId}-${toId}`}
										className="flex min-h-13 flex-wrap items-center gap-x-3 py-1.5"
									>
										<MemberAvatar name={fromId === member.id ? toName : fromName} size={32} />
										<span className="min-w-0 flex-1 basis-[7rem] text-sm [overflow-wrap:anywhere]">
											{tSettings('debt', {
												side: debtSide({ fromId, toId }, viewerMemberId),
												from: fromName,
												to: toName,
											})}
										</span>
										<span className="ml-auto shrink-0 text-body font-semibold">
											{formatMoney(cents, currency, { locale })}
										</span>
									</li>
								))}
							</ul>
						</>
					)}

					{!loading && fixedCosts.length > 0 && (
						<p className="text-meta [overflow-wrap:anywhere]">
							{tFixedCosts('moveOutPauses', {
								names: format.list(fixedCosts, { type: 'conjunction' }),
							})}
						</p>
					)}
					{!loading && freedChores.length > 0 && (
						<p className="text-meta [overflow-wrap:anywhere]">
							{tChores('freed', { names: format.list(freedChores, { type: 'conjunction' }) })}
						</p>
					)}
					{!loading && !loadError && finalMail && (
						<p className="text-muted-foreground text-meta">
							{t('finalMail', { mode, name: member.name })}
						</p>
					)}

					{submitError && (
						<Alert variant="destructive">
							<AlertDescription>{submitError}</AlertDescription>
						</Alert>
					)}
				</div>

				<AlertDialogFooter>
					<AlertDialogCancel
						disabled={submitting}
						aria-label={selfLeave ? t('cancelLeaveLabel') : undefined}
					>
						{tSettings('actions.cancel')}
					</AlertDialogCancel>
					<Button
						variant="destructive"
						onClick={(event) => {
							event.preventDefault();
							void handleConfirm();
						}}
						disabled={submitting || loading}
						aria-label={selfLeave ? t('confirmLeaveLabel') : undefined}
					>
						{submitting && <Spinner aria-hidden />}
						{byMode('confirm')}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
