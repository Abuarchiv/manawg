'use client';

import { SendHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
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
	const id = useId();
	const field = useRef<HTMLInputElement>(null);
	const [email, setEmail] = useState('');
	const [pending, setPending] = useState(false);
	const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

	async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
		event.preventDefault();
		if (pending) return;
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
				text: t(
					Object.hasOwn(ERROR_KEYS, res.error)
						? ERROR_KEYS[res.error as keyof typeof ERROR_KEYS]
						: 'failed',
					{ max: MAX_ACTIVE_INVITES },
				),
			});
			field.current?.focus();
			return;
		}
		setEmail('');
		onSent?.();
		setMessage({
			tone: 'ok',
			text:
				res.data.status === 'duplicate'
					? t('duplicate')
					: res.data.status === 'unconfirmed'
						? t('unconfirmed')
						: t('sent'),
		});
	}

	return (
		<form onSubmit={submit} noValidate className="grid gap-2">
			<div className="flex min-h-16 items-center gap-2 rounded-3xl bg-secondary py-2 pr-2.5 pl-5 transition-shadow has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
				<label htmlFor={id} className="min-w-0 flex-1 cursor-text">
					<span className="block text-xs text-muted-foreground">{t('label')}</span>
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
					size="icon"
					disabled={email.trim().length === 0}
					aria-busy={pending}
					aria-label={pending ? t('sending') : t('send')}
				>
					{pending ? <Spinner aria-hidden /> : <SendHorizontal aria-hidden />}
				</Button>
			</div>
			<p
				id={`${id}-status`}
				aria-live="polite"
				className={cn(
					'min-h-4 px-5 text-xs text-muted-foreground',
					message?.tone === 'error' && 'text-meta text-destructive-text',
					message?.tone === 'ok' && 'text-foreground',
				)}
			>
				{message?.text ?? t('privacy')}
			</p>
		</form>
	);
}
