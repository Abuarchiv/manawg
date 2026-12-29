import type { Catalog } from '../catalog';
import type de from '../de/expenses-recurring';

export default {
	page: {
		title: 'Spese fisse',
		counter: 'Attive: {active, number}, in totale: {total, number}',
		perMonth: 'Al mese',
		add: 'Aggiungi spesa fissa',
		skeletonLabel: 'Caricamento delle spese fisse',
		loadError: {
			lead: 'Impossibile caricare le spese fisse',
			retry: 'Ricarica spese fisse',
		},
		boundary: {
			title: 'Al momento le spese fisse non si caricano',
		},
	},
	deleteDialog: {
		title: 'Eliminare la spesa fissa?',
		description: '«{description}» verrà eliminata. Le spese già registrate restano.',
		cancel: 'Annulla',
		confirm: 'Elimina',
	},
	notice: {
		created: 'Hai aggiunto {name}',
		updated: 'Hai salvato {name}',
		resumed: '{name} riprende',
		paused: '{name}: in pausa',
		undo: 'Annulla',
		deleted: 'Hai eliminato {name}',
		resumeFailed: 'Impossibile riattivare {name}',
		pauseFailed: 'Impossibile mettere in pausa {name}',
		deleteFailed: 'Impossibile eliminare {name}',
		keyUnavailable: 'Impossibile salvare il modello della spesa fissa in modo affidabile. Riprova.',
	},
	list: {
		next: 'Prossimi pagamenti',
		paused: 'In pausa',
		prorated: 'I costi meno frequenti contano qui sopra con la loro parte mensile.',
		monthlyPart:
			'{name} conta per {amount} al mese.{involved, select, yes { La tua quota è {own}.} other {}}',
		emptyTitle: 'Ancora nessuna spesa fissa',
		emptyHint:
			'Aggiungi ciò che si paga ogni mese. ManaWG lo registra come spesa quando è in scadenza.',
		suggestions: 'Suggerimenti',
		suggestion: {
			rent: 'Affitto',
			electricity: 'Luce',
			internet: 'Internet',
			streaming: 'Netflix',
		},
	},
	missing: {
		row: 'Diviso senza {names}: {what}',
		several: '{count, number} spese fisse',
		rowDetail: 'Vedi le quote',
		title: 'Aggiungi alla divisione',
		hint: 'Vale dal prossimo pagamento. Le spese già registrate non cambiano.',
		each: '{after} a testa invece di\u00a0{before}',
		person: '{name}: {after} invece di\u00a0{before}',
		newPerson: '{name}: {after}',
		range: 'da {low} a\u00a0{high}',
		custom: 'Qui ci sono importi personalizzati. Modificali tu.',
		edit: 'Apri',
		add: '{count, plural, one {Aggiungi {name}} other {Aggiungi tutti}}',
		leave: 'Lascia così',
		added: '{names} ora {count, plural, one {partecipa} other {partecipano}}',
		you: 'Qui non ci sei ancora. Per aggiungerti, chiedi a {names}.',
	},
	found: {
		row: 'Aggiungere «{name}» alle spese fisse?',
		detail: '{amount}, registrata {count, number} volte a distanza di un mese',
		dismiss: 'Nascondi il suggerimento per {name}',
	},
	row: {
		openDetails: 'Apri i dettagli:',
		unknownPayer: 'sconosciuto',
		next: '{payer, select, you {{day}, paghi tu} other {{day}, paga {name}}}',
		status: {
			pausedMovedOut: 'In pausa, qualcuno ha lasciato la casa',
			paused: 'In pausa',
			notBooked: 'Non viene registrata',
			overdue: '{payer}, scadenza superata: {date}',
		},
		you: 'Tu',
		interval: '{months, plural, =1 {ogni mese} =12 {ogni anno} other {ogni # mesi}}',
		ownShare: 'La tua quota {amount}',
		withoutYou: 'Senza di te',
		movedOutWillPause: 'Spese fisse che andranno in pausa: {titles}',
		movedOutPaused:
			'In pausa perché un membro che divide questi costi ha lasciato la casa. Adegua le quote, poi riattivala.',
		movedOutBlocked:
			'Non viene registrata perché un membro che divide questi costi ha lasciato la casa. Adegua le quote o metti in pausa la spesa.',
		resume: 'Riattiva',
		pause: 'Pausa',
		editLabel: 'Modifica {description}',
		notAllowed:
			'Solo chi ha creato questa spesa fissa o un admin della casa può modificarla, metterla in pausa o eliminarla.',
	},
	detail: {
		nextBooking: 'Prossimo pagamento',
		perMonth: 'Al mese',
		edit: 'Modifica',
		more: 'Altre azioni: {description}',
	},
	modal: {
		createTitle: 'Nuova spesa fissa',
		editTitle: 'Modifica spesa fissa',
		discardTitle: 'Scartare le modifiche?',
		discardBody:
			'Chiudendo si perdono le modifiche non salvate a questa spesa fissa. Non viene salvato nulla.',
		keepEditing: 'Continua a modificare',
		discard: 'Scarta',
	},
	form: {
		description: 'Descrizione',
		descriptionPlaceholder: {
			groceries: 'es. Cassetta di verdura',
			household: 'es. Pulizie',
			housing: 'es. Affitto',
			leisure: 'es. Netflix',
			transport: 'es. Car sharing',
			other: 'es. Assicurazione',
		},
		amount: 'Importo di ogni pagamento',
		paidBy: 'Pagata da',
		you: 'Tu',
		interval: 'Si ripete',
		every: '{months, plural, =1 {Ogni mese} =12 {Ogni anno} other {Ogni # mesi}}',
		firstDue: 'Prima scadenza',
		dueEmpty: 'Scegli un giorno',
		nextDue: 'Prossima scadenza',
		missedBookings:
			'Questo giorno è già passato. {count, plural, one {Viene aggiunto # pagamento arretrato} other {Vengono aggiunti # pagamenti arretrati}} e la casa riceve un messaggio.',
		create: 'Aggiungi spesa fissa',
		save: 'Salva',
		error: {
			description: 'Inserisci una breve descrizione.',
			dueMissing: 'Manca la scadenza.',
			dueOutOfRange: 'Scegli una data al massimo un anno indietro e dieci anni avanti.',
			amountPositive: 'Inserisci un importo maggiore di {zero}, es. {example}.',
			amountDecimals:
				'{digits, plural, =0 {Inserisci l’importo senza decimali.} one {Al massimo # decimale.} other {Al massimo # decimali.}}',
			amountMax: 'L’importo può essere al massimo {max}.',
			noMembers: 'Non ci sono membri.',
			invalidShare:
				'Almeno una quota non è valida. Inserisci un importo valido o lascia vuoto il campo.',
			invalidWeight: 'Inserisci un numero intero da 1 a 9 per almeno una persona.',
			splitsEmpty: 'La divisione è vuota. Inserisci almeno un importo.',
		},
	},
	split: {
		legend: 'Divisione',
		open: 'Cambia la divisione',
		equalSummary: '{count, plural, one {# persona} other {# persone}}',
		modeLabel: 'Divisione di questa spesa fissa',
		equal: 'Parti uguali',
		manual: 'Manuale',
		shares: 'Quote',
		weightHint: 'Dai a ogni persona un peso da 1 a 9. Lascia vuoto se non ha una quota.',
		sumHintNoTotal: 'La somma delle quote deve corrispondere all’importo totale.',
		sumHint:
			'Assegnati {sum} di {total}, {state, select, match {tutto torna} short {mancano {amount}} other {{amount} di troppo}}',
	},
	errors: {
		saveCreated: 'Impossibile aggiungere la spesa fissa',
		saveUpdated: 'Impossibile aggiornare la spesa fissa',
		action: 'Impossibile salvare la modifica',
		delete: 'Impossibile eliminare la spesa fissa',
		actionFallback: '{subject}. Riprova tra poco.',
		notOwner: 'Solo chi ha creato questa spesa fissa o un admin della casa può farlo.',
		gone: 'Questa spesa fissa non esiste più. Ricarica l’elenco.',
		currencyFixed:
			'La valuta di una spesa fissa non si può cambiare. Eliminala e creane una nuova.',
		invalidRequest: 'La richiesta non era valida.',
		memberNotInWg: 'Almeno un membro non è più in questa casa.',
		paidByMustIncludeCaller:
			'Per cambiare importo, pagante o quote devi essere chi paga o avere una quota maggiore di zero.',
		changedSave:
			'Nel frattempo questa spesa fissa è stata registrata come spesa o modificata. L’elenco è stato ricaricato. Modificala di nuovo.',
		changedAction:
			'Questa spesa fissa è appena stata registrata come spesa o modificata. L’elenco è stato ricaricato. Riprova.',
		amountInvalid: 'Controlla l’importo.',
		descriptionInvalid: 'Inserisci una descrizione.',
		intervalInvalid: 'Scegli un intervallo valido.',
		dueDateInvalid: 'Controlla la prossima scadenza.',
		splitsMismatch:
			'Gli importi non coincidono: la somma delle quote deve corrispondere esattamente al totale.',
		idInvalid: 'Impossibile identificare la voce.',
		deleteFailed: 'Ricarica l’elenco e controlla se la voce esiste ancora.',
	},
} satisfies Catalog<typeof de>;
