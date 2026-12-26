'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PasswordResetForm } from '@/components/auth/PasswordResetForm';
import { PasswordResetRequest } from '@/components/auth/PasswordResetRequest';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { buttonVariants } from '@/components/ui/button';

/** Behind the link of the reset mail: the new password, or another link once that one is dead. */
export function ResetClient({
	recovery,
	continueTo,
}: {
	/** `choose` confirms the password of a fresh account, null means there is no valid link. */
	recovery: 'reset' | 'choose' | null;
	continueTo: string;
}) {
	const t = useTranslations('entry.reset');
	const ta = useTranslations('auth.reset');
	const frame = useTranslations('entry.frame');
	const [requesting, setRequesting] = useState(recovery === null);
	const [email, setEmail] = useState('');
	const [sentTo, setSentTo] = useState<string | null>(null);
	const choosing = recovery === 'choose' && !requesting;
	return (
		<EntryFrame
			title={sentTo ? t('sentTitle') : choosing ? t('choose') : t('title')}
			description={
				sentTo ? undefined : requesting ? t('newLink') : choosing ? t('chooseHint') : t('recovery')
			}
			headingId="password-reset-heading"
			photo={sentTo ? 'messenger' : 'sphinx'}
			backHref="/login"
			backLabel={frame('backToSignIn')}
		>
			{requesting ? (
				<div className="flex flex-col gap-3">
					<PasswordResetRequest
						email={email}
						setEmail={setEmail}
						sentTo={sentTo}
						onSent={setSentTo}
					/>
					<Link href="/login" className={buttonVariants({ variant: 'quiet' })}>
						{ta('back')}
					</Link>
				</div>
			) : (
				<PasswordResetForm continueTo={continueTo} onNewLink={() => setRequesting(true)} />
			)}
		</EntryFrame>
	);
}
