'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { rememberInviteShared } from '@/components/wg/invite-share';
import { NETWORK_ERROR_CODE } from '@/core/http/error-codes';
import { apiFetch } from '@/core/infra/api-client';
import { cn } from '@/shared/lib/cn';
import { MAX_ACTIVE_INVITES } from '@/shared/lib/limits';

interface Props {
	shareCode: string;
	memberId: string;
	/** Called after the server answered; a sent mail adds an active invitation. */
	onSent?: () => void;
}

const ERROR_KEYS = {
	email_invalid: 'emailInvalid',
	invite_limit_reached: 'limitReached',
	invite_rate_limited: 'rateLimited',
	mail_unavailable: 'mailUnavailable',
} as const;

/** Sends the invitation mail; the address is only used for this one mail. */
export function InviteByMailForm({ shareCode, memberId, onSent }: Props) {
	const t = useTranslations('shell.inviteMail');
	const tErrors = useTranslations('common.errors');
	const id = useId();
	const field = useRef<HTMLInputElement>(null);
	const status = useRef<HTMLParagraphElement>(null);
	const [email, setEmail] = useState('');
	const [pending, setPending] = useState(false);
	const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

	// With large text the answer lands below the fold of a small sheet.
	useEffect(() => {
		if (message) status.current?.scrollIntoView({ block: 'nearest' });
	}, [message]);

	async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
		event.preventDefault();
		if (pending) return;
		if (!email.trim()) {
			field.current?.focus();
			return;
		}
		setPending(true);
		setMessage(null);
		const res = await apiFetch<{ status: 'sent' | 'duplicate' | 'unconfirmed' }>(
			`/api/wg/${encodeURIComponent(shareCode)}/invitations`,
			{ method: 'POST', memberId, body: JSON.stringify({ email }) },
		);
		setPending(false);
		if (!res.ok) {
			setMessage({
				tone: 'error',
				text:
					res.error === NETWORK_ERROR_CODE
						? tErrors('network')
						: t(
								Object.hasOwn(ERROR_KEYS, res.error)
									? ERROR_KEYS[res.error as keyof typeof ERROR_KEYS]
									: 'failed',
								{ max: MAX_ACTIVE_INVITES },
							),
			});
			// The reason right below scrolls into view instead.
			field.current?.focus({ preventScroll: true });
			return;
		}
		setEmail('');
		if (res.data.status !== 'duplicate') rememberInviteShared(memberId);
		onSent?.();
		setMessage({
			tone: 'ok',
			text:
				res.data.status === 'duplicate'
					? t('duplicate')
					: res.data.status === 'unconfirmed'
						? t('unconfirmed')
						: t('sent', { email: email.trim() }),
		});
	}

	return (
		<form onSubmit={submit} noValidate className="grid gap-2">
			<div className="flex min-h-12 flex-wrap items-center justify-end gap-2 rounded-3xl bg-secondary p-1 pl-5 transition-shadow has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
				<label htmlFor={id} className="min-w-0 flex-1 basis-32 cursor-text">
					<span className="sr-only">{t('label')}</span>
					<input
						ref={field}
						id={id}
						type="email"
						inputMode="email"
						autoComplete="off"
						enterKeyHint="send"
						placeholder={t('placeholder')}
						value={email}
						onChange={(event) => {
							setEmail(event.target.value);
							setMessage(null);
						}}
						// Not disabled: that would close the keyboard and lose the focus.
						readOnly={pending}
						required
						aria-describedby={`${id}-status`}
						aria-invalid={message?.tone === 'error' ? true : undefined}
						className="w-full bg-transparent text-body font-semibold outline-none placeholder:font-normal placeholder:text-muted-foreground"
					/>
				</label>
				<Button
					type="submit"
					variant="secondary"
					className={cn(
						'bg-background hover:bg-background',
						!email.trim() && 'text-muted-foreground hover:text-muted-foreground',
					)}
					aria-busy={pending}
					aria-label={pending ? t('sending') : t('send')}
				>
					{/* The word keeps the width while the wheel turns in its place. */}
					<span className={cn(pending && 'invisible')}>{t('submit')}</span>
					{pending && <Spinner className="absolute" aria-hidden />}
				</Button>
			</div>
			<p
				ref={status}
				id={`${id}-status`}
				aria-live="polite"
				className={cn(
					// Two lines at once: a message then takes the place of the hint without moving the sheet.
					'min-h-[2lh] px-5 text-meta text-balance [overflow-wrap:anywhere] text-muted-foreground',
					message?.tone === 'error' && 'text-destructive-text',
					message?.tone === 'ok' && 'text-foreground',
				)}
			>
				{message?.text ?? t('privacy')}
			</p>
		</form>
	);
}
