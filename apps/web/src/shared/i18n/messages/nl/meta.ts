import type { Catalog } from '../catalog';
import type de from '../de/meta';

export default {
	brand: {
		title: 'ManaWG, de app voor huisgenoten: uitgaven, boodschappen en schoonmaakrooster',
		description:
			'Met ManaWG delen jullie uitgaven, regelen jullie de boodschappen en verdelen jullie taken in het schoonmaakrooster. De app is gratis en werkt in de browser.',
	},
	manifest: {
		description:
			'Uitgaven, schoonmaakrooster, boodschappen en prikbord voor jullie huis, ook offline te gebruiken.',
		shortcutName: 'Deelnemen aan een huis',
		shortcutShortName: 'Deelnemen',
		shortcutDescription: 'Deelnemen aan een huis met een uitnodigingslink',
	},
	authReset: { title: 'Wachtwoord opnieuw instellen' },
	agentConsent: {
		title: 'AI-assistent koppelen',
		description: 'Geef een AI-assistent toegang tot je huizen in ManaWG.',
	},
	invite: {
		title: 'Je bent uitgenodigd voor een huis',
		description:
			'Sluit je aan bij je huis op ManaWG: uitgaven, schoonmaakrooster, boodschappen en prikbord. Gratis, in de browser.',
	},
	discover: {
		description:
			'{description} De app voor huisgenoten: uitgaven, schoonmaakrooster, boodschappen en prikbord.',
	},
	join: {
		title: 'Huis aanmaken of deelnemen',
		description: 'Maak een huis aan of neem deel met een uitnodiging.',
	},
	signIn: { title: 'Inloggen' },
	notFound: { title: 'Pagina niet gevonden' },
	offline: { title: 'Offline' },
	register: {
		title: 'Account aanmaken',
		description: 'Maak je ManaWG-account aan om een huis op te zetten of eraan deel te nemen.',
	},
	wg: { fallbackName: 'Huis', notFound: 'Huis niet gevonden' },
	pages: {
		recurring: 'Vaste lasten',
		statement: 'Maandoverzicht',
		activity: 'Activiteit',
		expenses: 'Uitgaven',
		chat: 'Chat',
		shopping: 'Boodschappen',
		settings: 'Instellingen',
		import: 'Uitgaven importeren',
		calendar: 'Agenda',
		reminders: 'Herinneringen',
		pinboard: 'Prikbord',
		chores: 'Schoonmaakrooster',
		supplies: 'Voorraad',
	},
} satisfies Catalog<typeof de>;
