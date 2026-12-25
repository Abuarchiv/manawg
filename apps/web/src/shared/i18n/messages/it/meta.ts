import type { Catalog } from '../catalog';
import type de from '../de/meta';

export default {
	brand: {
		title: 'ManaWG, l’app per coinquilini: spese, spesa e piano pulizie',
		description:
			'Con ManaWG condividete le spese, organizzate la spesa e vi dividete i compiti con il piano pulizie. L’app è gratuita e funziona nel browser.',
	},
	manifest: {
		description: 'Spese, piano pulizie, spesa e bacheca per la tua casa, anche offline.',
		shortcutName: 'Entra in una casa',
		shortcutShortName: 'Entra',
		shortcutDescription: 'Entra in una casa con un link di invito',
	},
	authReset: { title: 'Reimposta password' },
	agentConsent: {
		title: 'Collega un assistente IA',
		description: 'Consenti a un assistente IA di accedere alle tue case in ManaWG.',
	},
	invite: {
		title: 'Hai un invito in una casa',
		description:
			'Entra nella tua casa su ManaWG: spese, piano pulizie, spesa e bacheca. Gratis, nel browser.',
	},
	discover: {
		description: '{description} L’app per coinquilini: spese, piano pulizie, spesa e bacheca.',
	},
	join: {
		title: 'Crea una casa o entra in una',
		description: 'Crea una casa o entra in una con un invito.',
	},
	signIn: { title: 'Accedi' },
	notFound: { title: 'Pagina non trovata' },
	offline: { title: 'Offline' },
	register: {
		title: 'Crea account',
		description: 'Crea il tuo account ManaWG per creare una casa o entrare in una.',
	},
	wg: { fallbackName: 'Casa', notFound: 'Casa non trovata' },
	pages: {
		recurring: 'Spese fisse',
		statement: 'Riepilogo mensile',
		activity: 'Attività',
		expenses: 'Spese',
		chat: 'Chat',
		shopping: 'Spesa',
		settings: 'Impostazioni',
		import: 'Importa spese',
		calendar: 'Calendario',
		reminders: 'Promemoria',
		pinboard: 'Bacheca',
		chores: 'Piano pulizie',
		supplies: 'Scorte',
	},
} satisfies Catalog<typeof de>;
