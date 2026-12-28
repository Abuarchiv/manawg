import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Modifica spesa fissa',
		editQueuedTemplate: 'Modifica spesa fissa in coda',
		editQueuedExpense: 'Modifica spesa in coda',
		edit: 'Modifica spesa',
		add: 'Nuova spesa',
	},
	submit: {
		saveTemplate: 'Salva spesa fissa',
		saveTemplateAria: 'Salva spesa fissa',
		saveAsExpense: 'Salva come spesa',
		save: 'Salva spesa',
		saveAria: 'Salva spesa',
	},
	fields: {
		description: 'Descrizione',
		descriptionPlaceholder: 'es. Spesa della settimana',
		amount: 'Importo',
		category: 'Categoria',
		date: 'Data',
		paidBy: 'Pagata da',
		yourShare: 'La tua quota',
		dateMissing: 'Scegli una data',
		you: 'Tu',
		payerYou: '{name} (tu)',
		payerLocked: 'Non si può cambiare in seguito.',
	},
	actions: {
		loadServer: 'Carica versione del server',
		keepDraft: 'Tieni la mia bozza',
	},
	draft: {
		replaceTitle: 'Scartare la bozza?',
		replaceBody:
			'I dati non salvati verranno sostituiti da «{description}». Le spese già salvate restano.',
		replaceKeep: 'Tieni bozza',
		replaceDiscard: 'Scarta bozza',
		closeTitle: 'Conservare i dati inseriti?',
		closeBody: 'Puoi continuare più tardi.',
		closeContinue: 'Torna alla spesa',
		closeDiscard: 'Scarta',
		closeKeep: 'Tieni per dopo',
		existingKept: 'La bozza esistente viene conservata.',
		replaceWith: 'Scarta la bozza e usa «{description}»',
		kept: 'Bozza, non ancora salvata',
		clear: 'Svuota',
		notSynced: 'Non ancora sincronizzata. La modifica verrà inviata quando torni online.',
	},
	split: {
		alone: 'Per ora ci sei solo tu. La spesa conta solo per te, potrai modificarla dopo.',
		toggleAria: 'Divisione',
		equal: 'Parti uguali',
		equalAria: 'Divisione: parti uguali',
		manual: 'Manuale',
		manualAria: 'Divisione: manuale',
		shares: 'Quote',
		sharesAria: 'Divisione: per quote',
		weightAria: '{self, select, yes {Tu, il tuo peso} other {Peso di {name}}}, da 1 a 9',
		weightHint: 'Dai a ogni persona un peso da 1 a 9. Lascia vuoto se non ha una quota.',
		lockedHint:
			'Le quote di chi ha lasciato la casa restano invariate. Gli altri si dividono il resto.',
		movedOut: '(non abita più qui)',
		shareAria:
			'{self, select, yes {Tu, la tua quota} other {Quota di {name}}} in {currency, select, EUR {euro} other {{currency}}}',
		shareAriaMovedOut:
			'Quota di {name} in {currency, select, EUR {euro} other {{currency}}}, non abita più qui. La quota resta invariata.',
		zeroHint: 'Lascia vuoto o inserisci {zero} per nessuna quota.',
		settledShareLocked:
			'La quota di {name} ({previous}) è già pagata{removed, select, yes {} other { e ora sarebbe {next}}}. Prima togli la spunta accanto a {name} nella spesa.',
		participantsAria: 'Persone coinvolte',
		distribute: 'Dividi il resto',
	},
	extras: {
		addReceipt: 'Aggiungi',
		attached: 'Allegata',
		receipt: 'Ricevuta',
		repeat: 'Ripeti',
		never: 'Mai',
		repeatHint: 'Si registra di nuovo da sola in data {date} e compare in Spese fisse.',
		readReceipt: 'Leggi l’importo dalla ricevuta',
		readingReceipt: 'Lettura della ricevuta…',
		receiptFound: 'Rilevato: {details}',
		receiptApply: 'Usa',
		receiptNothing: 'Nessun importo trovato sulla ricevuta.',
		receiptMatches: 'L’importo corrisponde già.',
	},
	duplicate: {
		hint: 'Già registrata? {day}, pagata da {name}: «{title}»',
	},
	blocked: {
		settledShare: 'La quota di {name} è già pagata.',
		amount: 'L’importo non è ancora corretto.',
		open: 'Mancano {amount}',
		tooMuch: '{amount} di troppo',
		ownShare: 'Senza una tua quota, può registrarla solo {payer}.',
		uploading: 'La ricevuta si sta ancora caricando.',
	},
	intervals: {
		monthly: 'ogni mese',
		quarterly: 'ogni tre mesi',
		halfYearly: 'ogni sei mesi',
		yearly: 'ogni anno',
		everyMonths: 'ogni {count} mesi',
	},
	validation: {
		description: 'Inserisci una breve descrizione.',
		date: 'Scegli una data non futura.',
		amountDecimals:
			'{digits, plural, =0 {Inserisci l’importo senza decimali.} one {Al massimo # decimale.} other {Al massimo # decimali.}}',
		amountTooLarge: 'L’importo può essere al massimo {max}.',
		amountInvalid: 'Inserisci un importo maggiore di {zero}, es. {example}.',
	},
	notices: {
		receiptUploadFailed: 'Impossibile caricare la ricevuta. Riprova o rimuovila.',
		draftBroken:
			'Non è più possibile collegare questa bozza alla sua spesa. Riapri la spesa originale o scarta la bozza.',
		draftBrokenKept:
			'Non è più possibile collegare questa bozza alla sua spesa. I tuoi dati sono conservati; riapri la spesa originale o scarta la bozza.',
		reloadFailed: 'Impossibile ricaricare l’elenco. Riprova tra poco.',
		conflict:
			'Nel frattempo questa spesa è stata modificata. Ricarica l’elenco, poi decidi quale versione è giusta.',
		templateUnavailable:
			'Al momento questa spesa fissa non è disponibile. Aggiorna la pagina e riprova.',
		saved: 'Spesa salvata.',
		updated: 'Spesa aggiornata.',
		savedLent:
			'{count, plural, one {Salvata. Hai anticipato {amount} per {name}.} other {Salvata. Hai anticipato {amount} per {count} persone.}}',
		savedOwe: 'Salvata. La tua quota: {amount}.',
		savedOwn: 'Salvata. Solo per te, niente da dividere.',
		noMoneyMoved: 'I pagamenti si fanno fuori dall’app.',
		repeatSaved: 'Ora è anche in Spese fisse.',
		repeatFailed: 'La spesa è salvata, ma non in Spese fisse. Aggiungila lì di nuovo.',
		keyUnavailableExpense: 'Impossibile inviare la spesa in modo affidabile. Riprova.',
		keyUnavailableRecurring: 'Impossibile inviare la spesa fissa in modo affidabile. Riprova.',
		keyUnavailableTemplate: 'Impossibile salvare la spesa fissa in modo affidabile. Riprova.',
		recurringQueued:
			'Spesa in coda offline. La spesa fissa cambia solo quando torni di nuovo online.',
		recurringQueueBlocked:
			'L’archivio offline è bloccato. Impossibile mettere in coda la spesa fissa, l’operazione è stata annullata.',
		recurringBooked: 'Spesa fissa registrata.',
		templateSavedOffline: 'La spesa fissa è in attesa di connessione.',
		templateGoneRemoved: 'Questa spesa fissa non esiste più.',
		templateUpdated: 'Spesa fissa aggiornata.',
		templateSaved: 'Spesa fissa salvata.',
		queueBlockedDraft: 'L’archivio offline è bloccato. Tieni aperta la bozza e riprova più tardi.',
		offlineDraftCleanupFailed:
			'Salvata offline, ma non è stato possibile rimuovere la vecchia bozza. Controlla la coda offline.',
		draftCleanupFailed: 'Salvata, ma non è stato possibile rimuovere la vecchia bozza offline.',
		queueEditAlreadySent: 'La voce è già stata inviata. Controlla l’elenco.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'La richiesta non era valida.',
		splitSumMismatch:
			'Gli importi non tornano. La somma delle quote deve corrispondere esattamente al totale.',
		paidByMustIncludeCaller:
			'Se aggiungi una spesa per un’altra persona, la tua quota deve essere maggiore di zero.',
		notTemplateOwner:
			'Solo chi ha creato questa spesa fissa o un admin della casa può modificarla o eliminarla.',
		recurringNotFound: 'Questa spesa fissa non esiste più. Ricarica le spese.',
		editedExpenseDeleted:
			'La spesa originale è stata eliminata. Le modifiche non salvate restano nella bozza; puoi copiarle o scartare la bozza.',
		save: {
			subject: 'Impossibile salvare la spesa',
			amountInvalid: 'L’importo non è valido.',
			descriptionInvalid: 'La descrizione deve avere da 1 a {max} caratteri.',
			currencyInvalid: 'La valuta non è valida.',
			imageInvalid: 'L’allegato non è valido.',
			imageRemoved: 'L’allegato è stato rimosso. Caricalo di nuovo.',
			expectedUpdatedAtInvalid: 'Ricarica l’elenco e riprova.',
			occurredAtInvalid: 'Controlla la data della spesa.',
			splitsDuplicateDebtor:
				'La divisione include una persona due volte. Ogni persona può comparire una sola volta.',
			notPayer: 'Solo chi ha pagato può modificare questa spesa.',
			hasSettledShares:
				'Una quota è già pagata, quindi importo e divisione restano invariati; puoi ancora modificare descrizione, data e categoria.',
			recurringPaused: 'Questa spesa fissa è in pausa. Riattivala in Spese fisse.',
			recurringAdvanced:
				'Questa spesa fissa è già stata registrata per questa scadenza. Ricarica le spese e controlla l’elenco.',
			recurringChanged:
				'Nel frattempo questa spesa fissa è stata modificata. L’elenco è stato ricaricato: controlla importo e divisione, poi registrala di nuovo.',
			memberNotInWg: 'Almeno un membro non è più in questa casa.',
			insertFailed: 'Controlla l’elenco delle spese e riprova.',
			splitInsertFailed:
				'Impossibile salvare la spesa per intero: ricarica le spese e controlla la divisione.',
			fetchFailed: 'La spesa potrebbe essere stata salvata: ricarica le spese e controlla la voce.',
		},
		template: {
			subject: 'Impossibile salvare la spesa fissa',
			memberNotInWg: 'Almeno un membro di questa spesa fissa non è più in questa casa.',
			insertFailed: 'Controlla l’elenco e riprova.',
			updateFailed: 'Impossibile aggiornare la spesa fissa: ricarica le spese e controllala.',
			amountInvalid: 'Controlla l’importo.',
			descriptionInvalid: 'Inserisci una descrizione.',
			intervalInvalid: 'Scegli un intervallo valido.',
			dueDateInvalid: 'Controlla la prossima scadenza.',
			changed:
				'Questa spesa fissa è appena stata usata o modificata. Ricarica le spese e modificala di nuovo.',
		},
		templateDelete: {
			subject: 'Impossibile eliminare la spesa fissa',
			idInvalid: 'Impossibile identificare questa spesa fissa.',
			deleteFailed: 'Ricarica le spese e controlla se esiste ancora.',
		},
		advance: {
			alreadyAdvanced:
				'La spesa è stata registrata, ma la spesa fissa era già passata alla scadenza successiva. Controlla se è stata registrata due volte.',
			updateFailed:
				'La spesa è stata registrata, ma non è stato possibile spostare la spesa fissa alla scadenza successiva. Ricarica le spese e controlla la prossima scadenza.',
			generic:
				'La spesa è stata registrata, ma non è stato possibile spostare la spesa fissa alla scadenza successiva. Ricontrolla più tardi.',
		},
		split: {
			invalidShare:
				'Almeno una quota non è valida. Inserisci un importo valido o lascia vuoto il campo.',
			invalidWeight: 'Inserisci un numero intero da 1 a 9 per almeno una persona.',
			empty: 'Inserisci almeno un importo.',
			noMembers: 'Scegli almeno una persona coinvolta.',
		},
	},
} satisfies Catalog<typeof de>;
