import type { Catalog } from '../catalog';
import type de from '../de/offline';
import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired: 'La voce forse è già salvata, ma la tua ultima modifica no.',
		replayExpired: 'La voce forse è già salvata, controlla nella casa.',
		invalidActionTime: 'La voce forse è già salvata, controlla nella casa.',
		serverCheck: '{detail}',
		imageMissing: 'La foto non è più su questo dispositivo.',
		imageRemoved: 'La foto non esiste più.',
		recurringAdvance: 'La spesa è salvata, la prossima data della spesa fissa non ancora.',
		reauth: 'Accedi e verrà inviato.',
		idempotency: 'Non ha ancora funzionato, si riproverà più tardi.',
	},
	copy: {
		synced: '{count, plural, one {# modifica inviata.} other {# modifiche inviate.}}',
		remaining:
			'{count, plural, one {# modifica ancora in attesa.} other {# modifiche ancora in attesa.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline: '{count, plural, one {# modifica inviata.} other {# modifiche inviate.}}',
		replayUnsupported:
			'Questo browser non può inviare nulla da qui. Apri ManaWG tramite https in un browser aggiornato.',
		nothingLeft: 'Tutto inviato.',
		nothingSynced: 'Non è ancora stato inviato nulla, tutto resta salvato.',
		syncNotStarted: 'Non ha funzionato, tutto resta salvato.',
	},
	summary: {
		verbatim: '{text}',
		shopping: {
			title: 'Lista della spesa',
			fallback: 'Nuovo articolo',
			itemFallback: 'Articolo',
		},
		shoppingUpdate: '{bought, select, yes {Spunta {name}} other {Rimetti {name} in lista}}',
		announcement: { title: 'Bacheca', fallback: 'Nuovo post' },
		absence: { title: 'Piano pulizie', detail: 'Assenza' },
		chore: { title: 'Piano pulizie', fallback: 'Nuovo compito' },
		choreComplete: { title: 'Piano pulizie', detail: 'Spunta compito' },
		expense: { title: 'Spese', fallback: 'Nuova spesa' },
		expenseUpdate: { title: 'Spesa modificata', fallback: 'Spesa' },
		recurring: { title: 'Spese fisse', fallback: 'Nuova spesa fissa' },
		recurringAdvance: { title: 'Spese fisse', detail: 'Prossima data' },
	},
	queue: {
		title: 'Non inviato',
		waiting: 'Verrà inviato quando torni online.',
		meta: '{place}, {time}',
		send: 'Invia ora',
		edit: 'Modifica',
		editLabel: 'Modifica: {name}',
		look: 'Controlla',
		lookLabel: '{name}: controlla nella casa',
		withoutPhoto: 'Invia senza foto',
		withoutPhotoLabel: '{name}: invia senza foto',
		discard: 'Scarta',
		discardLabel: 'Scarta: {name}',
		discardTitle: 'Scartare la voce?',
		discardBody: '«{name}» non è stato inviato e andrà perso.',
		keep: 'Conserva',
		draftExists: 'Nel modulo c’è qualcosa di non finito. Prima salvalo o scartalo.',
		storageBlocked: 'Il browser non consente di salvare in questo momento.',
	},
} satisfies Catalog<typeof de>;
