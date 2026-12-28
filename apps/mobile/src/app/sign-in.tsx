import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, type TextInputInstance } from 'react-native';
import { isValidEmail } from '@/components/auth/email-format';
import { SIGN_IN_PASSWORD_MIN_LENGTH } from '@/core/auth/password-rules';
import type { MessageKey } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { EntryLayout } from '~/components/entry-layout';
import { PlateButton } from '~/components/plate-button';
import { Button, ErrorText, Field, Typography, underlined } from '~/components/ui';
import { ApiError, api } from '~/lib/api';
import { legalUrl } from '~/lib/config';
import { type NativeKey, useRichT, useT } from '~/lib/i18n';
import { openLink } from '~/lib/open-link';
import { pendingInvite } from '~/lib/pending-invite';
import { useSession } from '~/lib/session';
import { FONT, useColors } from '~/lib/theme';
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

function passwordError(error: unknown): ErrorKey {
	if (!(error instanceof ApiError)) return 'auth.failure.signIn';
	if (error.status === 0) return 'auth.failure.network';
	if (error.status === 429) return 'auth.failure.rateLimit';
	if (error.code === 'invalid_credentials') return 'native.passwordWrong';
	return error.code === 'email_not_confirmed' ? 'auth.failure.unconfirmed' : 'auth.failure.signIn';
}

/** Sign-in and registration with a mailed code, or sign-in with a password, as in the web app. */
export default function SignIn() {
	const t = useT();
	const router = useRouter();
	const { refresh } = useSession();
	// Set by an invitation, which opens this page above itself.
	const { mode } = useLocalSearchParams<{ mode?: 'register' | 'sign-in' }>();
	const [registering, setRegistering] = useState(mode === 'register');
	const [withPassword, setWithPassword] = useState(false);
	const [password, setPassword] = useState('');
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const [code, setCode] = useState('');
	const [sentTo, setSentTo] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	const [resendIn, setResendIn] = useState(0);
	const codeInput = useRef<TextInputInstance>(null);
	const { ref: emailField, previous: beforeEmail } = useNextField();
	const { ref: passwordField, previous: beforePassword } = useNextField();

	useEffect(() => {
		if (resendIn <= 0) return;
		const timer = setTimeout(() => setResendIn(resendIn - 1), 1000);
		return () => clearTimeout(timer);
	}, [resendIn]);

	// Back after the app was closed for the mailed code. A guest without an account would wait in vain
	// for a code to sign in, while registering also lets in somebody who has one.
	useEffect(() => {
		if (mode) return;
		void pendingInvite().then((token) => token && setRegistering(true));
	}, [mode]);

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

	async function signIn() {
		const address = email.trim().toLowerCase();
		if (!isValidEmail(address)) return setError(t('auth.validEmail'));
		if (!password) {
			return setError(t('auth.signIn.password', { min: SIGN_IN_PASSWORD_MIN_LENGTH }));
		}
		setBusy(true);
		setError(null);
		try {
			await api('/api/auth/sign-in', { method: 'POST', body: { email: address, password } });
			await refresh();
		} catch (cause) {
			setError(t(passwordError(cause)));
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
			const invited = (await pendingInvite()) !== null;
			await api('/api/auth/code-verify', {
				method: 'POST',
				body: { email: sentTo, token, ...nameBody, ...(invited ? { invited } : {}) },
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
			hint={
				sentTo
					? t(registering ? 'auth.signUp.sent' : 'auth.code.sent', { email: sentTo })
					: t('native.tagline')
			}
			plate="house"
			{...(sentTo
				? {
						onBack: () => {
							setSentTo(null);
							setError(null);
						},
					}
				: mode && router.canGoBack()
					? { onBack: () => router.back() }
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
						style={{
							fontSize: 24,
							lineHeight: 30,
							letterSpacing: 6,
							fontVariant: ['tabular-nums'],
						}}
					/>
					<PlateButton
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
							placeholder={t('entry.start.displayNamePlaceholder')}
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
						{...(withPassword
							? beforePassword
							: { returnKeyType: 'send', onSubmitEditing: () => void requestCode() })}
					/>
					{withPassword ? (
						<Field
							ref={passwordField}
							label={t('auth.fields.password')}
							value={password}
							onChangeText={setPassword}
							secureTextEntry
							autoCapitalize="none"
							autoCorrect={false}
							autoComplete="current-password"
							textContentType="password"
							returnKeyType="go"
							onSubmitEditing={() => void signIn()}
						/>
					) : (
						<Typography variant="meta" color="mutedForeground">
							{keepTail(t('auth.signUp.codeHint'))}
						</Typography>
					)}
					<ErrorText>{error}</ErrorText>
					<PlateButton
						label={t(
							withPassword
								? 'auth.signIn.submit'
								: registering
									? 'auth.signUp.submit'
									: 'auth.code.send',
						)}
						busy={busy}
						onPress={() => void (withPassword ? signIn() : requestCode())}
					/>
					{registering ? null : (
						<TextLink
							action={t(withPassword ? 'auth.sections.code' : 'auth.sections.password')}
							onPress={() => {
								setWithPassword(!withPassword);
								setPassword('');
								setError(null);
							}}
						/>
					)}
					<TextLink
						prompt={registering ? t('entry.register.hasAccount') : t('auth.prompt.noAccount')}
						action={registering ? t('entry.register.signIn') : t('auth.prompt.create')}
						onPress={() => {
							setRegistering(!registering);
							setWithPassword(false);
							setPassword('');
							setError(null);
						}}
					/>
					<Consent registering={registering} />
				</>
			)}
		</EntryLayout>
	);
}

/** The last words of a sentence stay together, so no single word is left on a line of its own. */
const keepTail = (text: string) =>
	text.replace(/ (?=\S+ \S+$)/, '\u00a0').replace(/ (?=\S+$)/, '\u00a0');

/** The sentence about terms and privacy policy, with both as links; the web app asks the same. */
function Consent({ registering }: { registering: boolean }) {
	const t = useT();
	const rich = useRichT();
	const colors = useColors();
	const terms = legalUrl('terms');
	const privacy = legalUrl('privacy');
	if (!terms || !privacy) return null;
	const link = (words: string, url: string) => (
		<Typography
			variant="meta"
			accessibilityRole="link"
			onPress={() => openLink(url)}
			style={{ textDecorationLine: 'underline', textDecorationColor: colors.foreground }}
		>
			{words}
		</Typography>
	);
	return (
		<Typography variant="meta" color="mutedForeground" style={{ textAlign: 'center' }}>
			{rich(registering ? 'entry.legal.consentRegister' : 'entry.legal.consentSignIn', {
				terms: link(t('entry.legal.consentTerms'), terms),
				privacy: link(t('entry.legal.consentPrivacy'), privacy),
			})}
		</Typography>
	);
}

/** A question in plain grey and the answer as the link: only that part is dark and underlined. */
function TextLink({
	prompt,
	action,
	onPress,
}: {
	prompt?: string;
	action: string;
	onPress: () => void;
}) {
	const colors = useColors();
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={prompt ? `${prompt} ${action}` : action}
			onPress={onPress}
			style={{
				minHeight: 44,
				flexDirection: 'row',
				flexWrap: 'wrap',
				alignItems: 'center',
				justifyContent: 'center',
				columnGap: 4,
			}}
		>
			{prompt ? (
				<Typography variant="meta" color="mutedForeground">
					{prompt}
				</Typography>
			) : null}
			<Typography
				variant="meta"
				style={[underlined(colors.foreground), { fontFamily: FONT.semibold }]}
			>
				{action}
			</Typography>
		</Pressable>
	);
}
