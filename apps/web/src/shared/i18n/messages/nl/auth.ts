import type { Catalog } from '../catalog';
import type de from '../de/auth';

export default {
	sections: {
		signUp: 'Registreren met e-mail',
		code: 'Inloggen met een e-mailcode',
		password: 'Inloggen met wachtwoord',
		reset: 'Wachtwoord opnieuw instellen',
	},
	fields: {
		email: 'E-mailadres',
		password: 'Wachtwoord',
		name: 'Je naam',
		code: 'Code van {length, number} cijfers',
		newPassword: 'Nieuw wachtwoord',
		confirmPassword: 'Wachtwoord bevestigen',
	},
	failure: {
		credentials:
			'Het e-mailadres of wachtwoord klopt niet. Controleer je invoer of stel je wachtwoord opnieuw in.',
		unconfirmed:
			'Je e-mailadres is nog niet bevestigd. Open de link in de bevestigingsmail en log daarna in.',
		rateLimit: 'Te veel pogingen. Wacht een paar minuten en probeer het opnieuw.',
		network: 'Geen verbinding met de inlogdienst. Controleer je verbinding en probeer het opnieuw.',
		weakPassword: 'Kies een langer of ander wachtwoord dat je nergens anders gebruikt.',
		signIn: 'Inloggen kon nu niet worden afgerond. Probeer het opnieuw.',
		mail: 'De e-mail kon nu niet worden verzonden. Probeer het opnieuw.',
	},
	or: 'of',
	validEmail: 'Vul een geldig e-mailadres in.',
	mismatch: 'De wachtwoorden komen niet overeen.',
	otherEmail: 'Ander e-mailadres gebruiken',
	resendIn: 'Opnieuw versturen over {seconds, number} s',
	spamHint: 'Niets ontvangen? Kijk in je spammap.',
	signIn: {
		incomplete: 'Het inloggen is nog niet afgerond. Controleer je e-mail en probeer het opnieuw.',
		confirmationResent:
			'Als dit adres op bevestiging wacht, hebben we de e-mail opnieuw verzonden. Kijk ook in je spammap.',
		forgot: 'Wachtwoord vergeten?',
		resend: 'Bevestigingsmail opnieuw versturen',
		submit: 'Inloggen',
		password: 'Vul je wachtwoord in. Het heeft minstens {min, number} tekens.',
	},
	code: {
		title: 'Code invoeren',
		invalid: 'Vul de code van {length, number} cijfers uit de e-mail in.',
		wrong: 'De code klopt niet of is verlopen. Vraag een nieuwe aan.',
		rateLimit: 'Te veel pogingen. Wacht even.',
		send: 'Code per e-mail versturen',
		sent: 'Verzonden naar {email}, als daar een account bij hoort.',
		resent: 'De code is opnieuw verzonden.',
		resendIn: 'Code opnieuw versturen over {seconds, number} s',
		resend: 'Code opnieuw versturen',
		submit: 'Inloggen',
	},
	signUp: {
		name: 'Vul je naam in.',
		codeHint: 'We mailen je een code. Een wachtwoord heb je niet nodig.',
		sent: 'Verzonden naar {email}.',
		submit: 'Doorgaan',
		confirm: 'Account aanmaken',
	},
	reset: {
		tooShort: 'Het wachtwoord moet minstens {min, number} tekens lang zijn.',
		saved: 'Wachtwoord opgeslagen.',
		same: 'Het nieuwe wachtwoord moet anders zijn dan het huidige.',
		failed: 'Het wachtwoord kon nu niet worden gewijzigd. Vraag een nieuwe link aan.',
		back: 'Terug naar inloggen',
		hint: 'Minstens {min, number} tekens.',
		saving: 'Wachtwoord opslaan…',
		save: 'Wachtwoord opslaan',
		sendLink: 'Link versturen',
		sent: 'Als {email} bij een account hoort, komt daar zo een link aan. Daarmee stel je een nieuw wachtwoord in.',
		resend: 'Link opnieuw versturen',
		newLink: 'Nieuwe link aanvragen',
	},
	social: {
		signIn: 'Inloggen met {provider}',
		signUp: 'Registreren met {provider}',
		link: '{provider} koppelen',
		pendingSignIn: 'Inloggen met {provider} wordt gestart…',
		pendingLink: '{provider} wordt gekoppeld…',
		linkFailed: 'Het account kon niet worden gekoppeld. Probeer het later opnieuw.',
		unreachable:
			'Inloggen is nu niet beschikbaar. Controleer je verbinding en probeer het opnieuw.',
	},
	prompt: { noAccount: 'Nog geen account?', create: 'Account aanmaken' },
} satisfies Catalog<typeof de>;
