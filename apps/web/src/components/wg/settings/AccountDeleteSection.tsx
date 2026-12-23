'use client';

import Link from 'next/link';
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
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { RemovePersonIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { RowButton, RowIcon } from '@/components/wg/settings/rows';
import { getLocalAccount } from '@/core/auth/local-account';
import { noteSessionExpiry } from '@/core/infra/api-client';

/**
 * Deletes the account after the word was typed. One quiet button for the entry pages, or with `row`
 * a settings row that says what happens.
 */
export function AccountDeleteSection({ row = false }: { row?: boolean }) {
	const t = useTranslations('settings.accountDelete');
	const common = useTranslations('common');
	const actions = useTranslations('settings.actions');
	const confirmWord = t('confirmWord');
	const signInAgain = t('signInAgain');
	const [stage, setStage] = useState<'idle' | 'confirm' | 'pending'>('idle');
	const [confirmText, setConfirmText] = useState('');
	const [error, setError] = useState<string | null>(null);
	// Focus the cancel button so iOS does not open the keyboard unprompted.
	const cancelRef = useRef<HTMLButtonElement>(null);
	const deleteAbortRef = useRef<AbortController | null>(null);
	useEffect(() => () => deleteAbortRef.current?.abort(), []);

	useEffect(() => {
		if (!error) return;
		document.getElementById('delete-account-confirm')?.focus({ preventScroll: true });
		// With large text the message lies below the visible dialog area.
		document.getElementById('delete-account-error')?.scrollIntoView({ block: 'nearest' });
	}, [error]);

	async function handleDelete(): Promise<void> {
		setStage('pending');
		setError(null);
		const abort = new AbortController();
		deleteAbortRef.current = abort;
		const account = getLocalAccount();
		const isCurrent = () => !abort.signal.aborted && getLocalAccount() === account;
		const onAccountChange = () => {
			if (getLocalAccount() !== account) abort.abort();
		};
		window.addEventListener('storage', onAccountChange);
		try {
			const res = await fetch('/api/account', { method: 'DELETE', signal: abort.signal });
			if (!isCurrent()) return;
			noteSessionExpiry(res, account);
			if (res.status === 503) {
				const result = await res.json().catch(() => null);
				if (!isCurrent()) return;
				if (
					result?.status === 'unknown' &&
					result?.error === 'account_deletion_outcome_unconfirmed'
				) {
					setError(t('unknownOutcome'));
					setStage('confirm');
					return;
				}
				if (result?.error === 'account_deletion_unavailable') {
					setError(t('unavailable'));
					setStage('confirm');
					return;
				}
			}
			if (res.status === 401) {
				setError(signInAgain);
				setStage('confirm');
				return;
			}
			if (res.status === 429) {
				setError(common('errors.rateLimited'));
				setStage('confirm');
				return;
			}
			if (res.status !== 200 && res.status !== 202) {
				setError(t('failed'));
				setStage('confirm');
				return;
			}
			const pending = res.status === 202;
			try {
				const { clearLocalAccountData, signOutSocialAccount } = await import('@/core/auth/client');
				if (!isCurrent()) return;
				try {
					const outcome = await signOutSocialAccount([], { signal: abort.signal });
					if (outcome.cancelled || abort.signal.aborted) return;
				} catch {
					if (!isCurrent()) return;
					await clearLocalAccountData(account, abort.signal);
				}
			} catch {
				// Browser storage failure does not change the server's accepted deletion.
			}
			const currentAccount = getLocalAccount();
			if (abort.signal.aborted || (currentAccount !== null && currentAccount !== account)) return;
			window.location.assign(`/?accountDeletion=${pending ? 'pending' : 'done'}`);
		} catch {
			if (isCurrent()) {
				setError(t('unknownOutcome'));
				setStage('confirm');
			}
		} finally {
			window.removeEventListener('storage', onAccountChange);
			if (deleteAbortRef.current === abort) deleteAbortRef.current = null;
			if (!isCurrent()) {
				setStage('idle');
				setConfirmText('');
			}
		}
	}

	const armed = confirmText === confirmWord;

	function openDialog(): void {
		setStage('confirm');
		setConfirmText('');
		setError(null);
	}

	return (
		<>
			{row ? (
				<RowButton
					onClick={openDialog}
					lead={
						<RowIcon>
							<RemovePersonIcon />
						</RowIcon>
					}
					label={<span className="text-destructive-text">{t('trigger')}</span>}
					detail={t('hint')}
				/>
			) : (
				<Button
					type="button"
					variant="ghost"
					className="w-full text-destructive-text"
					onClick={openDialog}
				>
					{t('trigger')}
				</Button>
			)}

			<AlertDialog
				open={stage !== 'idle'}
				onOpenChange={(open) => {
					if (!open && stage !== 'pending') setStage('idle');
				}}
			>
				<AlertDialogContent initialFocus={cancelRef}>
					<AlertDialogHeader>
						<AlertDialogMedia>
							<RemovePersonIcon aria-hidden />
						</AlertDialogMedia>
						<AlertDialogTitle>{t('dialogTitle')}</AlertDialogTitle>
						<AlertDialogDescription>{t('dialogBody')}</AlertDialogDescription>
					</AlertDialogHeader>
					<Field>
						<FieldLabel htmlFor="delete-account-confirm">
							{t('typeWord', { word: confirmWord })}
						</FieldLabel>
						<Input
							id="delete-account-confirm"
							type="text"
							value={confirmText}
							onChange={(e) => {
								setConfirmText(e.target.value.toUpperCase());
								setError(null);
							}}
							aria-describedby="delete-account-confirm-hint"
							readOnly={stage === 'pending'}
							className="text-center font-mono text-base tracking-[0.18em]"
							autoComplete="off"
						/>
						<FieldDescription id="delete-account-confirm-hint">{t('exportHint')}</FieldDescription>
					</Field>
					{error && (
						<Alert variant="destructive" id="delete-account-error">
							<AlertDescription>
								<div>{error}</div>
								{error === signInAgain && (
									<Button
										variant="outline"
										size="sm"
										className="mt-2 no-underline!"
										render={<Link href="/login" />}
										nativeButton={false}
									>
										{t('signInAgainBtn')}
									</Button>
								)}
							</AlertDescription>
						</Alert>
					)}
					<AlertDialogFooter>
						<AlertDialogCancel ref={cancelRef} disabled={stage === 'pending'}>
							{actions('cancel')}
						</AlertDialogCancel>
						<Button
							variant={armed ? 'destructive-solid' : 'destructive'}
							onClick={(event) => {
								event.preventDefault();
								void handleDelete();
							}}
							disabled={stage === 'pending' || !armed}
						>
							{stage === 'pending' && <Spinner aria-hidden />}
							{t('confirm')}
						</Button>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
