'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogMedia,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { LeaveIcon, TrashIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { MemberDeactivateDialog, type OpenDebt } from '@/components/wg/MemberDeactivateDialog';
import { AccountDeleteSection } from '@/components/wg/settings/AccountDeleteSection';
import { Group, Row, RowButton, RowIcon } from '@/components/wg/settings/rows';
import { deleteWgErrorMessage, subjectError } from '@/components/wg/settings/settings-errors';
import type { Member, WgSummary } from '@/components/wg/WgContextProvider';
import { useWg } from '@/components/wg/WgContextProvider';
import { forgetWg, getLocalAccount, type SessionMember } from '@/core/auth/local-account';
import { noteSessionExpiry, readApiErrorCode } from '@/core/infra/api-client';
import { useMessage } from '@/shared/i18n/message';
import { memberContextHeader } from '@/shared/lib/member-header';

interface DangerZoneSectionProps {
	wg: WgSummary;
	members: Member[];
	identity: SessionMember;
	debts: readonly OpenDebt[] | null | undefined;
}

const LEAVE = (
	<RowIcon>
		<LeaveIcon />
	</RowIcon>
);

/** Quiet end of the settings: leave the WG, delete it, delete the account. */
export function DangerZoneSection({ wg, members, identity, debts }: DangerZoneSectionProps) {
	const t = useTranslations('settings.dangerZone');
	const actions = useTranslations('settings.actions');
	const m = useMessage();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const router = useRouter();
	const { isAdmin } = useWg();
	const [deleteStage, setDeleteStage] = useState<'idle' | 'confirm' | 'pending'>('idle');
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [confirmText, setConfirmText] = useState('');
	const [leaving, setLeaving] = useState(false);
	// Focus the cancel button so iOS does not open the keyboard unprompted.
	const cancelRef = useRef<HTMLButtonElement>(null);
	const accountRef = useRef<string | null>(null);
	const mounted = useRef(true);
	const deleteAbortRef = useRef<AbortController | null>(null);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
			deleteAbortRef.current?.abort();
		};
	}, []);
	const lastMember = members.filter((m) => m.active).length <= 1;

	function leaveWg(outcome: 'left' | 'deleted' = 'left'): void {
		if (!mounted.current || accountRef.current !== getLocalAccount()) return;
		forgetWg(wg.shareCode);
		router.push(outcome === 'deleted' ? '/?deleted=1' : '/?left=1');
	}

	function openLeaveConfirm(): void {
		if (isAdmin || lastMember) return;
		accountRef.current = getLocalAccount();
		setLeaving(true);
		setDeleteStage('idle');
		setDeleteError(null);
		setConfirmText('');
	}

	function openDeleteConfirm(): void {
		if (!isAdmin) return;
		accountRef.current = getLocalAccount();
		setLeaving(false);
		setDeleteStage('confirm');
		setDeleteError(null);
		setConfirmText('');
	}

	async function handleDelete(): Promise<void> {
		if (!isAdmin) return;
		setDeleteStage('pending');
		setDeleteError(null);
		const abort = new AbortController();
		deleteAbortRef.current = abort;
		const account = getLocalAccount();
		accountRef.current = account;
		const isCurrent = () => !abort.signal.aborted && getLocalAccount() === account;
		try {
			const res = await fetch(`/api/wg/${encodedShareCode}`, {
				method: 'DELETE',
				headers: memberContextHeader(identity.memberId),
				signal: abort.signal,
			});
			if (!isCurrent()) return;
			noteSessionExpiry(res, account);
			if (res.status === 403) {
				setDeleteError(t('adminOnlyDelete'));
				setDeleteStage('confirm');
				return;
			}
			if (!res.ok) {
				const code = await readApiErrorCode(res);
				if (!isCurrent()) return;
				setDeleteError(m(deleteWgErrorMessage(res.status, code || null)));
				setDeleteStage('confirm');
				return;
			}
			leaveWg('deleted');
		} catch {
			if (isCurrent()) {
				setDeleteError(
					m(subjectError('settings.dangerZone.errors.subject', 'common.errors.network')),
				);
				setDeleteStage('confirm');
			}
		} finally {
			if (deleteAbortRef.current === abort) deleteAbortRef.current = null;
		}
	}

	return (
		<>
			<Group title={t('title')}>
				<div>
					{isAdmin || lastMember ? (
						<Row
							className="text-muted-foreground"
							lead={LEAVE}
							label={t('leaveTitle')}
							detail={
								isAdmin ? t(lastMember ? 'adminLastMember' : 'adminHandover') : t('leaveLastMember')
							}
						/>
					) : (
						<RowButton
							onClick={openLeaveConfirm}
							lead={LEAVE}
							label={<span className="text-destructive-text">{t('leaveTitle')}</span>}
							detail={t('leaveHint')}
						/>
					)}
					{isAdmin && (
						<RowButton
							onClick={openDeleteConfirm}
							lead={
								<RowIcon>
									<TrashIcon />
								</RowIcon>
							}
							label={<span className="text-destructive-text">{t('deleteTrigger')}</span>}
							detail={t('deleteHintAdmin')}
						/>
					)}
					<AccountDeleteSection row />
				</div>
			</Group>

			<AlertDialog
				open={deleteStage !== 'idle'}
				onOpenChange={(open) => {
					if (!open && deleteStage !== 'pending') {
						setDeleteStage('idle');
						setDeleteError(null);
						setConfirmText('');
					}
				}}
			>
				<AlertDialogContent initialFocus={cancelRef}>
					<AlertDialogHeader>
						<AlertDialogMedia>
							<TrashIcon aria-hidden />
						</AlertDialogMedia>
						<AlertDialogTitle>{t('dialog.title')}</AlertDialogTitle>
						<AlertDialogDescription>
							{t('dialog.body', { name: wg.name, code: wg.shareCode })}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<Field>
						<FieldLabel htmlFor="delete-wg-confirm">{t('dialog.codeLabel')}</FieldLabel>
						<Input
							id="delete-wg-confirm"
							type="text"
							value={confirmText}
							onChange={(e) => {
								setConfirmText(e.target.value.toUpperCase());
								setDeleteError(null);
							}}
							readOnly={deleteStage === 'pending'}
							className="text-center font-mono text-base tracking-[0.18em]"
							autoComplete="off"
						/>
					</Field>
					{deleteError && (
						<Alert variant="destructive">
							<AlertDescription>{deleteError}</AlertDescription>
						</Alert>
					)}
					<AlertDialogFooter>
						<AlertDialogCancel ref={cancelRef} disabled={deleteStage === 'pending'}>
							{actions('cancel')}
						</AlertDialogCancel>
						<Button
							variant="destructive"
							onClick={(event) => {
								event.preventDefault();
								void handleDelete();
							}}
							disabled={deleteStage === 'pending' || confirmText !== wg.shareCode}
						>
							{deleteStage === 'pending' && <Spinner aria-hidden />}
							{t('dialog.confirm')}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			{leaving && (
				<MemberDeactivateDialog
					encodedShareCode={encodedShareCode}
					member={{ id: identity.memberId, name: identity.name }}
					selfLeave
					debts={debts}
					viewerMemberId={identity.memberId}
					onClose={() => setLeaving(false)}
					onDeactivated={() => leaveWg()}
				/>
			)}
		</>
	);
}
