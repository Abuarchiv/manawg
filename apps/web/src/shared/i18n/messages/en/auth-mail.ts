import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'Confirm email',
	linkHint: 'The link is valid for one hour. If the button does not work:',
	legalNotice: 'Legal notice',
	privacyPolicy: 'Privacy policy',
	confirmation: {
		preheaderCode: 'Your code to create the account. Valid for one hour.',
		preheaderLink: 'One click, then you can sign in.',
		kicker: 'Create account',
		title: 'Confirm your email address.',
		codeBodyBefore: 'Enter this code in the app to confirm that ',
		codeBodyAfter: ' belongs to you. It is valid for one hour and works only once.',
		linkBodyBefore: 'So we know that ',
		linkBodyAfter: ' belongs to you. After that you can sign in.',
		codeAlternative: 'Or enter this code in the app instead:',
		footer: 'Did you not create an account? Ignore this email and nothing happens.',
		subjectCode: '{token} is your code to create the account',
		subject: 'Confirm your email address',
	},
	recovery: {
		preheader: 'The link is valid for one hour.',
		kicker: 'Password',
		title: 'Set a new password.',
		body: 'Someone requested a new password for this account. Use the link to choose one (at least 8 characters).',
		button: 'Reset password',
		footer: 'Did you not request this? Ignore this email. Your current password stays valid.',
		subject: 'Set a new password',
	},
	magicLink: {
		preheader: 'Valid for one hour.',
		kicker: 'Sign in',
		title: 'Your sign-in code.',
		body: 'Enter this code in the app. It is valid for one hour and works only once.',
		footer: 'Was this not you? Do not share the code with anyone. Your account stays protected.',
		subject: '{token} is your sign-in code',
	},
	emailChange: {
		preheader: 'Both links are needed, then the new address applies.',
		kicker: 'Change email',
		title: 'Confirm the change of your email address.',
		body: 'Your ManaWG address is about to change from {email} to {newEmail}. For your security we send one link to each address; the change applies once both are opened.',
		buttonHint: 'If the button does not work:',
		footer: 'Did you not request a change? Ignore this email and nothing happens.',
		subject: 'Confirm the change of your email address',
	},
	passwordChanged: {
		preheader: 'If this was you, there is nothing more to do.',
		kicker: 'Security',
		title: 'Your password was changed.',
		body: 'If this was you, there is nothing more to do. If not, set a new password right away with “Forgot your password?” on the sign-in page.',
		button: 'This was not me',
		footer: 'We always send security notices, even if you have unsubscribed from other emails.',
		subject: 'Your password was changed',
	},
} satisfies Catalog<typeof de>;
