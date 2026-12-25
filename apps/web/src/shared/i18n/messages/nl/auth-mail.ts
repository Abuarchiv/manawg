import type { Catalog } from '../catalog';
import type de from '../de/auth-mail';

// Texts of the Supabase Auth mails. `i18n:generate` writes them into supabase/templates and the
// Compose files; `{token}`, `{email}` and `{newEmail}` are what Auth fills in.
export default {
	confirmButton: 'E-mail bevestigen',
	linkHint: 'De link is een uur geldig. Werkt de knop niet? Gebruik dan deze link:',
	legalNotice: 'Colofon',
	privacyPolicy: 'Privacyverklaring',
	confirmation: {
		preheaderCode: 'Je code om je account aan te maken. Een uur geldig.',
		preheaderLink: 'Eén klik, daarna kun je inloggen.',
		kicker: 'Account aanmaken',
		title: 'Bevestig je e-mailadres.',
		codeBodyBefore: 'Voer deze code in de app in om te bevestigen dat ',
		codeBodyAfter: ' van jou is. De code is een uur geldig en werkt maar één keer.',
		linkBodyBefore: 'Zo weten we dat ',
		linkBodyAfter: ' van jou is. Daarna kun je inloggen.',
		codeAlternative: 'Of voer in plaats daarvan deze code in de app in:',
		footer: 'Heb je geen account aangemaakt? Negeer deze e-mail, dan gebeurt er niets.',
		subjectCode: '{token} is je code om je account aan te maken',
		subject: 'Bevestig je e-mailadres',
	},
	recovery: {
		preheader: 'De link is een uur geldig.',
		kicker: 'Wachtwoord',
		title: 'Stel een nieuw wachtwoord in.',
		body: 'Iemand heeft een nieuw wachtwoord voor dit account aangevraagd. Via de link stel je het in (minstens 8 tekens).',
		button: 'Wachtwoord opnieuw instellen',
		footer: 'Heb je dit niet aangevraagd? Negeer deze e-mail. Je huidige wachtwoord blijft geldig.',
		subject: 'Stel een nieuw wachtwoord in',
	},
	magicLink: {
		preheader: 'Een uur geldig.',
		kicker: 'Inloggen',
		title: 'Je inlogcode.',
		body: 'Voer deze code in de app in. De code is een uur geldig en werkt maar één keer.',
		footer: 'Was jij dit niet? Deel de code met niemand. Je account blijft beschermd.',
		subject: '{token} is je inlogcode',
	},
	emailChange: {
		preheader: 'Het nieuwe adres geldt pas als beide links zijn geopend.',
		kicker: 'E-mailadres wijzigen',
		title: 'Bevestig de wijziging van je e-mailadres.',
		body: 'Het e-mailadres van je ManaWG-account verandert straks van {email} naar {newEmail}. Voor je veiligheid sturen we naar elk adres een link; de wijziging geldt zodra beide links zijn geopend.',
		buttonHint: 'Werkt de knop niet? Gebruik dan deze link:',
		footer: 'Heb je geen wijziging aangevraagd? Negeer deze e-mail, dan gebeurt er niets.',
		subject: 'Bevestig de wijziging van je e-mailadres',
	},
	passwordChanged: {
		preheader: 'Was jij dit, dan hoef je niets meer te doen.',
		kicker: 'Beveiliging',
		title: 'Je wachtwoord is gewijzigd.',
		body: 'Was jij dit, dan hoef je niets meer te doen. Zo niet, stel dan meteen een nieuw wachtwoord in via “Wachtwoord vergeten?” op de inlogpagina.',
		button: 'Dit was ik niet',
		footer:
			'Beveiligingsmeldingen sturen we altijd, ook als je je voor andere e-mails hebt afgemeld.',
		subject: 'Je wachtwoord is gewijzigd',
	},
} satisfies Catalog<typeof de>;
