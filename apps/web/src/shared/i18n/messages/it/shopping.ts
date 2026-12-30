import type { Catalog } from '../catalog';
import type de from '../de/shopping';

export default {
	errorPage: {
		title: 'Al momento la spesa non si carica',
	},
	page: {
		supplies: {
			title: 'Scorte',
			empty: 'Guarda a colpo d’occhio cosa c’è in casa',
			full: '{count, plural, one {# cosa} other {# cose}}',
		},
		title: 'Spesa',
		reload: 'Ricarica lista',
	},
	load: { list: 'Impossibile caricare la lista della spesa' },
	trip: {
		action: 'Vado a fare la spesa',
		told: 'Gli altri sono avvisati',
		nobody: 'La notifica ora non arriva a nessuno. Meglio chiedere direttamente.',
		unsure: 'Non è certo che il messaggio sia arrivato.',
		offline: 'Per questo serve la connessione.',
		failed: 'Invio non riuscito. Riprova tra un momento.',
		behind:
			'{self, select, yes {Hai il debito più alto: tocca a te pagare.} other {{name} ha il debito più alto: tocca a {name} pagare.}}',
		ask: 'Chiedi in chat',
		askDraft: 'Vado a fare la spesa. Vi serve qualcosa?',
	},
	suggestions: {
		lowStock: 'In esaurimento',
		frequent: 'Comprati spesso',
		earlier: 'Già comprati',
		staples: 'Suggerimenti',
		quick: { milk: 'Latte', bread: 'Pane', coffee: 'Caffè', toiletPaper: 'Carta igienica' },
		addAria: 'Aggiungi {name}',
		added: 'Aggiunto: {name}.',
	},
	list: {
		sectionLabel: 'Articoli della spesa',
		showMore: 'Mostra altro ({count, number})',
		bought: '{count, plural, one {# comprato} other {# comprati}}',
		clearBought: 'Rimuovi tutti',
		clearBoughtAria: 'Rimuovi tutti (comprati: {count, number})',
	},
	stage: {
		count: '{count, number}',
		open: '{count, plural, one {articolo da comprare} other {articoli da comprare}}',
		allBought: 'Tutto comprato',
		empty: 'La lista è vuota',
		next: 'Cos’altro manca?',
		byYou: '{count, number} da te',
	},
	row: {
		checkReopenAria: 'Riapri {name}',
		checkCompleteAria: 'Segna {name} come comprato',
		saving: 'Salvataggio…',
		sentLater: 'Verrà inviato più tardi',
		addedBy: '{who, select, self {Aggiunto da te} other {Aggiunto da {name}}}',
		boughtBy: '{who, select, self {da te} other {da {name}}}',
		actionsAria: 'Azioni sull’articolo: {name}',
	},
	sheet: {
		name: 'Nome',
		quantity: 'Quantità (facoltativa)',
		addedBy: 'Aggiunto da',
		boughtBy: 'Comprato da',
		you: 'Te',
		save: 'Salva',
		saving: 'Salvataggio…',
		markBought: 'Segna come comprato',
		reopen: 'Rimetti in lista',
		menuAria: 'Altre azioni: {name}',
		remove: 'Rimuovi articolo',
		removeTitle: 'Eliminare «{name}» per sempre?',
		removeBody: 'L’azione non si può annullare.',
		removeConfirm: 'Elimina per sempre',
		removing: 'Eliminazione…',
		cannotRemove:
			'{known, select, yes {Solo {name} o un admin può rimuoverlo.} other {Solo un admin può rimuoverlo.}}',
	},
	paste: {
		title: 'Incolla una lista',
		confirm: 'Aggiungi {count, number}',
		asText: 'Incolla come testo',
		skipped: 'Già in lista: {names}',
		rest: '{count, plural, one {# altro articolo} other {altri # articoli}}: poi incolla di nuovo la lista.',
		nothingNew: 'È già tutto in lista.',
	},
	addBar: {
		placeholder: 'Aggiungi articolo',
		example: 'es. 2 avocado',
		nameAria: 'Nome dell’articolo',
		addAria: 'Aggiungi articolo',
	},
	receipt: {
		inCart: '{count, number} nel carrello',
		cta: 'Aggiungi spesa',
		dismiss: 'Non ora',
		description: 'Spesa: {names}',
	},
	skeleton: { loadingAria: 'Caricamento della lista della spesa' },
	clearDialog: {
		title: 'Rimuovere gli articoli comprati?',
		description:
			'{count, plural, one {# articolo comprato viene rimosso} other {# articoli comprati vengono rimossi}} definitivamente per tutta la casa. Quelli da comprare restano.',
		cancel: 'Annulla',
		confirm: 'Rimuovi',
	},
	errors: {
		sentence: '{subject}.',
		addSubject: 'Impossibile salvare l’articolo',
		nameInvalid: 'Il nome deve avere tra 1 e {max} caratteri.',
		quantityInvalid: 'La quantità può avere al massimo {max} caratteri.',
		statusInvalid: 'Lo stato non è valido.',
		requestInvalid: 'La richiesta non era valida.',
		insertFailed: 'Controlla la lista della spesa e riprova.',
		addFallback: 'Non è stato possibile aggiungere l’articolo. Riprova tra un momento.',
		idInvalid: 'Questo articolo della spesa non è più identificabile.',
		subjectChecked: 'Impossibile spuntare «{name}»',
		subjectReopened: 'Impossibile riaprire «{name}»',
		subjectRemoved: 'Impossibile rimuovere «{name}»',
		subjectChanged: 'Impossibile modificare «{name}»',
		actionFallback: '{subject}. Riprova tra un momento.',
		duplicate: '«{name}» è già in lista tra le cose da comprare.',
		duplicateWithQuantity:
			'«{name}» è già in lista tra le cose da comprare. Tocca l’articolo per cambiare la quantità.',
		onList:
			'Già in lista: {names}.{amounts, select, yes { Le nuove quantità non sono state applicate. Tocca un articolo per cambiarle.} other {}}',
		clearNotAdmin: 'Solo gli admin possono rimuovere gli articoli comprati per tutta la casa.',
		clearSubject: 'Impossibile rimuovere gli articoli comprati',
	},
	toggle: {
		itemGone: 'Questo articolo della spesa non esiste più ed è stato tolto dalla tua lista.',
		queueBlocked:
			'Questo browser non può salvare nulla senza internet. La modifica non è stata applicata.',
		statusChanged: 'Lo stato della spesa è cambiato. Controlla la lista aggiornata.',
		pendingChange:
			'«{name}» ha una modifica non ancora inviata. La trovi nelle impostazioni, in «Dati».',
		versionMissing: 'L’articolo si sta aggiornando. Controlla la lista e riprova.',
		keyUnavailable:
			'Non è stato possibile salvare lo stato della spesa in modo affidabile. Riprova.',
	},
	removal: {
		storageBlocked:
			'Il browser blocca l’archiviazione per questa pagina. Non è stato possibile rimuovere l’articolo.',
		notAllowed: 'Può rimuoverlo solo chi ha aggiunto l’articolo o un admin della casa.',
		cleared: 'Articoli comprati rimossi.',
	},
	edit: {
		nameEmpty: 'Il nome non può essere vuoto.',
		waitingForSync: 'Questo articolo non è ancora stato inviato. Potrai modificarlo dopo.',
		versionMissing: 'L’articolo si sta aggiornando. Riprova tra un momento.',
		changed: 'L’articolo è cambiato. Controlla la versione aggiornata e riprova.',
		needsConnection: 'Per modificare serve una connessione.',
	},
	add: {
		keyUnavailable: 'Non è stato possibile salvare l’articolo in modo affidabile. Riprova.',
		retryHint:
			'Non è stato possibile aggiungere l’articolo. Controlla se è già in lista e riprova.',
		queueBlocked:
			'Questo browser non può salvare nulla senza internet. Lascia il testo com’è e riprova più tardi.',
		draftCleanupFailedOffline:
			'Salvato, ma non è stato possibile rimuovere la vecchia bozza. La trovi nelle impostazioni, in «Dati».',
		draftCleanupFailed: 'Salvato, ma non è stato possibile rimuovere la vecchia bozza.',
		queueEditAlreadySent: 'L’articolo è già stato inviato. Controlla la lista.',
		deliveryFailed: 'Salvato. Non è stato possibile inviare tutte le notifiche push.',
		deliveryUnknown: 'Salvato. Non è stato possibile confermare l’invio delle notifiche push.',
	},
} satisfies Catalog<typeof de>;
