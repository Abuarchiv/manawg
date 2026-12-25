'use client';

import { useState } from 'react';
import type { AuthFormProps, BusyAction } from './auth-form-shared';
import { EmailCodeForm } from './EmailCodeForm';
import { useEmailCode } from './use-email-code';

/**
 * Registration with name and e-mail address: the mailed code creates the account and signs in.
 * No password is chosen; one can be set later under Settings > Access.
 */
export function useEmailSignUp(props: AuthFormProps & { next: string }) {
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const code = useEmailCode({
		...props,
		email,
		setEmail,
		signUpName: name,
		setSignUpName: setName,
	});
	return { code, name, setName };
}

export function EmailSignUpForm({
	auth,
	busy,
}: {
	auth: ReturnType<typeof useEmailSignUp>;
	busy: BusyAction;
}) {
	return (
		<EmailCodeForm
			auth={auth.code}
			busy={busy}
			signUp={{ name: auth.name, setName: auth.setName }}
		/>
	);
}
