import { useEffect, useRef, useState } from 'react';
import {
	KeyboardAvoidingView,
	Platform,
	Pressable,
	ScrollView,
	type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isValidEmail } from '@/components/auth/email-format';
import type { MessageKey } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { Button, ErrorText, Field, Typography } from '~/components/ui';
import { ApiError, api } from '~/lib/api';
import { type NativeKey, useT } from '~/lib/i18n';
import { useSession } from '~/lib/session';
import { useColors } from '~/lib/theme';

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
	return error.status < 500 ? 'auth.code.wrong' : 'auth.failure.signIn';
}

/** Sign-in and registration with a mailed code, the same flow the web app uses. */
export default function SignIn() {
	const t = useT();
	const colors = useColors();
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
		<SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
			<KeyboardAvoidingView
				style={{ flex: 1 }}
				behavior={Platform.OS === 'ios' ? 'padding' : undefined}
			>
				<ScrollView
					keyboardShouldPersistTaps="handled"
					contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }}
				>
					<Typography variant="title" accessibilityRole="header">
						{title}
					</Typography>
					{sentTo ? (
						<>
							<Typography variant="meta" color="mutedForeground">
								{registering
									? t('auth.signUp.sent', { email: sentTo })
									: t('auth.code.sent', { email: sentTo, create: '' }).trim()}
							</Typography>
							<Field
								ref={codeInput}
								label={t('auth.fields.code', { length: CODE_LENGTH })}
								value={code}
								onChangeText={onCodeChange}
								keyboardType="number-pad"
								textContentType="oneTimeCode"
								autoComplete="one-time-code"
								autoFocus
								style={{ fontSize: 22, letterSpacing: 4 }}
							/>
							<ErrorText>{error}</ErrorText>
							<Button
								label={registering ? t('auth.signUp.confirm') : t('auth.code.submit')}
								busy={busy}
								onPress={() => void verify(code)}
							/>
							<Button
								variant="plain"
								disabled={resendIn > 0 || busy}
								label={
									resendIn > 0
										? t('auth.code.resendIn', { seconds: resendIn })
										: t('auth.code.resend')
								}
								onPress={() => void requestCode()}
							/>
							<TextLink
								label={t('auth.otherEmail')}
								onPress={() => {
									setSentTo(null);
									setError(null);
								}}
							/>
						</>
					) : (
						<>
							<Typography variant="meta" color="mutedForeground">
								{t('auth.signUp.codeHint')}
							</Typography>
							{registering ? (
								<Field
									label={t('auth.fields.name')}
									value={name}
									onChangeText={setName}
									maxLength={MEMBER_NAME_MAX_LENGTH}
									autoComplete="name"
									textContentType="name"
								/>
							) : null}
							<Field
								label={t('auth.fields.email')}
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
				</ScrollView>
			</KeyboardAvoidingView>
		</SafeAreaView>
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
