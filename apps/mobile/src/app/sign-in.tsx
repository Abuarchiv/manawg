import { useEffect, useRef, useState } from 'react';
import { Pressable, type TextInputInstance } from 'react-native';
import { isValidEmail } from '@/components/auth/email-format';
import type { MessageKey } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { EntryLayout } from '~/components/entry-layout';
import { Button, ErrorText, Field, Typography } from '~/components/ui';
import { ApiError, api } from '~/lib/api';
import { type NativeKey, useT } from '~/lib/i18n';
import { useSession } from '~/lib/session';
import { useNextField } from '~/lib/use-next-field';

const CODE_LENGTH = 8;
const RESEND_SECONDS = 60;

type ErrorKey = MessageKey | NativeKey;

function requestError(error: unknown): ErrorKey {
	if (!(error instanceof ApiError)) return 'auth.failure.mail';
	if (error.status === 0) return 'auth.failure.network';
	return error.status === 429 ? 'auth.failure.rateLimit' : 'auth.failure.mail';
}

function verifyError(error: unknown): ErrorKey {
	if (!(error instanceof ApiError)) return 'auth.failure.signIn';
	if (error.status === 0) return 'auth.failure.network';
	if (error.status === 429) return 'auth.code.rateLimit';
	return error.status < 500 ? 'native.codeWrong' : 'auth.failure.signIn';
}

/** Sign-in and registration with a mailed code, the same flow the web app uses. */
export default function SignIn() {
	const t = useT();
	const { refresh } = useSession();
	const [registering, setRegistering] = useState(false);
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [code, setCode] = useState('');
	const [sentTo, setSentTo] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [resendIn, setResendIn] = useState(0);
	const codeInput = useRef<TextInputInstance>(null);
	const { ref: emailField, previous: beforeEmail } = useNextField();

	useEffect(() => {
		if (resendIn <= 0) return;
		const timer = setTimeout(() => setResendIn(resendIn - 1), 1000);
		return () => clearTimeout(timer);
	}, [resendIn]);

	const nameBody = registering ? { name: name.trim() } : {};

	async function requestCode() {
		const address = email.trim().toLowerCase();
		if (registering && !name.trim()) return setError(t('auth.signUp.name'));
		if (!isValidEmail(address)) return setError(t('auth.validEmail'));
		setBusy(true);
		setError(null);
		try {
			await api('/api/auth/code-request', {
				method: 'POST',
				body: { email: address, ...nameBody },
			});
			setSentTo(address);
			setCode('');
			setResendIn(RESEND_SECONDS);
		} catch (cause) {
			setError(t(requestError(cause)));
		} finally {
			setBusy(false);
		}
	}

	async function verify(token: string) {
		if (busy) return;
		if (token.length !== CODE_LENGTH) {
			return setError(t('auth.code.invalid', { length: CODE_LENGTH }));
		}
		setBusy(true);
		setError(null);
		try {
			await api('/api/auth/code-verify', {
				method: 'POST',
				body: { email: sentTo, token, ...nameBody },
			});
			await refresh();
		} catch (cause) {
			setError(t(verifyError(cause)));
			codeInput.current?.focus();
		} finally {
			setBusy(false);
		}
	}

	function onCodeChange(text: string) {
		const digits = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
		setCode(digits);
		if (digits.length === CODE_LENGTH && digits !== code) void verify(digits);
	}

	const title = registering ? t('entry.register.title') : t('entry.start.titleSignIn');
	return (
		<EntryLayout
			title={sentTo ? t('native.enterCode') : title}
			hint={sentTo ? t('native.codeSentTo', { email: sentTo }) : t('native.tagline')}
			brand={!sentTo}
			{...(sentTo
				? {
						onBack: () => {
							setSentTo(null);
							setError(null);
						},
					}
				: {})}
		>
			{sentTo ? (
				<>
					{/* Without a key, React reuses the name field here and autoFocus does nothing. */}
					<Field
						key="code"
						ref={codeInput}
						label={t('auth.fields.code', { length: CODE_LENGTH })}
						hint={t('native.codeSpam')}
						error={error}
						value={code}
						onChangeText={onCodeChange}
						keyboardType="number-pad"
						textContentType="oneTimeCode"
						autoComplete="one-time-code"
						autoFocus
						style={{ fontSize: 24, lineHeight: 30, letterSpacing: 6 }}
					/>
					<Button
						label={registering ? t('auth.signUp.confirm') : t('auth.code.submit')}
						busy={busy}
						onPress={() => void verify(code)}
					/>
					<Button
						variant="plain"
						disabled={resendIn > 0 || busy}
						label={
							resendIn > 0 ? t('auth.code.resendIn', { seconds: resendIn }) : t('auth.code.resend')
						}
						onPress={() => void requestCode()}
					/>
				</>
			) : (
				<>
					{registering ? (
						<Field
							label={t('auth.fields.name')}
							value={name}
							onChangeText={setName}
							maxLength={MEMBER_NAME_MAX_LENGTH}
							autoComplete="name"
							textContentType="name"
							{...beforeEmail}
						/>
					) : null}
					<Field
						ref={emailField}
						label={t('auth.fields.email')}
						placeholder={t('native.emailPlaceholder')}
						value={email}
						onChangeText={setEmail}
						keyboardType="email-address"
						autoCapitalize="none"
						autoCorrect={false}
						autoComplete="email"
						textContentType="emailAddress"
						returnKeyType="send"
						onSubmitEditing={() => void requestCode()}
					/>
					<Typography variant="meta" color="mutedForeground">
						{t('auth.signUp.codeHint')}
					</Typography>
					<ErrorText>{error}</ErrorText>
					<Button
						label={registering ? t('auth.signUp.submit') : t('auth.code.send')}
						busy={busy}
						onPress={() => void requestCode()}
					/>
					<TextLink
						label={
							registering
								? `${t('entry.register.hasAccount')} ${t('entry.register.signIn')}`
								: `${t('auth.prompt.noAccount')} ${t('auth.prompt.create')}`
						}
						onPress={() => {
							setRegistering(!registering);
							setError(null);
						}}
					/>
				</>
			)}
		</EntryLayout>
	);
}

function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			style={{ minHeight: 44, justifyContent: 'center' }}
		>
			<Typography
				variant="meta"
				color="mutedForeground"
				style={{ textAlign: 'center', textDecorationLine: 'underline' }}
			>
				{label}
			</Typography>
		</Pressable>
	);
}
