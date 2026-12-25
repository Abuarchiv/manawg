import type { Catalog } from '../catalog';
import type de from '../de/server-pages';

export default {
	unsubscribe: {
		statement: {
			title: 'Disattiva il riepilogo mensile',
			question: 'Disattivare il riepilogo mensile?',
			explain:
				'Non riceverai più il riepilogo per e-mail all’inizio del mese. Resta disponibile nell’app.',
			done: 'Non riceverai più il riepilogo mensile per e-mail. Puoi riattivarlo nelle Impostazioni dell’app.',
		},
		reminders: {
			title: 'Disattiva i promemoria',
			question: 'Disattivare i promemoria sugli importi da saldare?',
			explain:
				'I coinquilini non potranno più ricordarti gli importi da saldare via e-mail o notifica push. I tuoi saldi restano visibili nell’app.',
			done: 'Non riceverai più promemoria. Puoi riattivarli nelle Impostazioni dell’app.',
		},
		onboarding: {
			title: 'Disattiva i consigli per iniziare',
			question: 'Disattivare i consigli per configurare la casa?',
			explain:
				'Non riceverai più le e-mail che ti ricordano di invitare i coinquilini o ti avvisano che è entrata la prima persona. Nell’app non cambia nulla.',
			done: 'Non riceverai più consigli per iniziare via e-mail.',
		},
		submit: 'Disattiva',
		hint: 'Puoi riattivarlo in qualsiasi momento nelle Impostazioni.',
		doneTitle: 'Disattivato',
		doneHeading: 'Disattivato.',
		invalidTitle: 'Link non valido',
		invalidBody:
			'Questo link non è valido o è scaduto. Modifica l’opzione nell’app, in Impostazioni.',
	},
} satisfies Catalog<typeof de>;
