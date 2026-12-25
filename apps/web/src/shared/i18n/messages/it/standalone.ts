import type { Catalog } from '../catalog';
import type de from '../de/standalone';

export default {
	errorPage: {
		somethingWrong: 'Qualcosa è andato storto',
		tryAgain: 'Riprova',
		toHome: 'Vai alla pagina iniziale',
		report: 'Segnala un problema via e-mail',
		reloadHint: 'Ricarica la pagina.',
	},
	time: {
		unknownDate: 'Data sconosciuta',
		unknownTime: 'Ora sconosciuta',
		rangeTo: '–',
	},
	push: {
		unreadable: 'Impossibile leggere la notifica.',
	},
} satisfies Catalog<typeof de>;
