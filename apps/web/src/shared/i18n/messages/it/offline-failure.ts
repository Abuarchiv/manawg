import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'Nessuna connessione',
		detail: 'Verrà inviato quando torni online.',
	},
	rateLimited: {
		title: 'Aspetta un momento',
		detail: 'Troppe richieste insieme, si riproverà tra poco.',
	},
	tooLarge: {
		title: 'Troppo grande',
		detail: 'La foto o il testo è troppo grande.',
	},
	accessMissing: {
		title: 'Nessun accesso',
		detail: 'In questo momento non hai accesso a questa casa.',
	},
	sessionExpired: {
		title: 'Sessione chiusa',
		detail: 'Accedi e verrà inviato.',
	},
	targetGone: {
		title: 'Non c’è più',
		detail: 'Questa voce non esiste più nella casa.',
	},
	serverNotReady: {
		title: 'Non raggiungibile ora',
		detail: 'ManaWG non è raggiungibile al momento, si riproverà tra poco.',
	},
	syncFailed: {
		title: 'Non inviato',
		detail: 'Non ha funzionato, si riproverà più tardi.',
	},
	rejected: {
		title: 'Non accettato',
		detail: 'La voce non è stata accettata così.',
	},
	maintenance: {
		title: 'Manutenzione',
		detail: 'ManaWG è in manutenzione, verrà inviato dopo.',
	},
	memberInvalid: {
		title: 'Non più nella casa',
		detail: 'Non fai più parte di questa casa.',
	},
	movedOut: {
		title: 'Hai lasciato la casa',
		detail: 'Risulta che hai lasciato questa casa.',
	},
	memberInAction: {
		title: 'Qualcuno se n’è andato',
		detail: 'Una persona presente nella voce non è più nella casa.',
	},
	flatLinkInvalid: {
		title: 'Link non più valido',
		detail: 'Il link a questa casa non è più valido.',
	},
	templateMissing: {
		title: 'Spesa fissa eliminata',
		detail: 'Questa spesa fissa non esiste più.',
	},
	recurringPaused: {
		title: 'Spesa fissa in pausa',
		detail: 'Nel frattempo questa spesa fissa è stata messa in pausa.',
	},
	shoppingMissing: {
		title: 'Non più in lista',
		detail: 'Questo non è più nella lista della spesa.',
	},
	templateChanged: {
		title: 'Spesa fissa modificata',
		detail: 'Nel frattempo qualcuno ha modificato questa spesa fissa.',
	},
	shoppingChanged: {
		title: 'Articolo modificato',
		detail: 'Nel frattempo qualcuno l’ha modificato nella lista della spesa.',
	},
	choreChanged: {
		title: 'Compito modificato',
		detail: 'Il compito è già fatto o tocca a qualcun altro.',
	},
	choreMissing: {
		title: 'Compito eliminato',
		detail: 'Il compito non è più nel piano pulizie.',
	},
	expenseChanged: {
		title: 'Spesa modificata',
		detail: 'Nel frattempo qualcuno ha modificato la spesa.',
	},
	expenseSettled: {
		title: 'Già saldata',
		detail: 'Una parte della spesa è già saldata.',
	},
	recurringAdvanced: {
		title: 'Già registrata',
		detail: 'Questa spesa fissa è già tra le spese.',
	},
	expenseMissing: {
		title: 'Spesa eliminata',
		detail: 'La spesa non esiste più.',
	},
	splitMissing: {
		title: 'Quota eliminata',
		detail: 'La quota non esiste più.',
	},
	imageInvalid: {
		title: 'Controlla la foto',
		detail: 'La foto non si può caricare.',
	},
	amountInvalid: {
		title: 'Controlla l’importo',
		detail: 'L’importo non è corretto.',
	},
	currencyInvalid: {
		title: 'Controlla la valuta',
		detail: 'Questa valuta non si può usare qui.',
	},
	splitsInvalid: {
		title: 'Controlla la divisione',
		detail: 'La divisione non corrisponde all’importo.',
	},
	entryInvalid: {
		title: 'Controlla la voce',
		detail: 'Nella voce manca qualcosa o qualcosa non è corretto.',
	},
	kindInvalid: {
		title: 'Controlla la categoria',
		detail: 'La bacheca non ha questa categoria.',
	},
	sourceInvalid: {
		title: 'Controlla il link',
		detail: 'Il link nel post non è più valido.',
	},
	quantityInvalid: {
		title: 'Controlla la quantità',
		detail: 'La quantità è troppo lunga.',
	},
	dateInvalid: {
		title: 'Controlla la data',
		detail: 'La data non è corretta.',
	},
	absenceOverlaps: {
		title: 'Assenza già segnata',
		detail: 'Per quel periodo risulta già un’assenza di questa persona.',
	},
	actionInvalid: {
		title: 'Controlla la voce',
		detail: 'La voce non è compatibile con la nuova versione dell’app, aggiungila di nuovo.',
	},
	targetInvalid: {
		title: 'Controlla la voce',
		detail: 'La voce a cui si riferisce non è stata trovata.',
	},
	statusInvalid: {
		title: 'Controlla lo stato',
		detail: 'Impossibile spuntare.',
	},
	intervalInvalid: {
		title: 'Controlla l’intervallo',
		detail: 'Il tempo tra le date non è corretto.',
	},
	reasonInvalid: {
		title: 'Controlla il motivo',
		detail: 'Il motivo è troppo lungo.',
	},
	choreIncomplete: {
		title: 'Forse già fatto',
		detail: 'Il compito forse è già spuntato, controlla il piano pulizie.',
	},
	expenseIncomplete: {
		title: 'Forse già salvata',
		detail: 'La spesa forse è già salvata, controlla le spese.',
	},
	saveUnconfirmed: {
		title: 'Forse già salvata',
		detail: 'La voce forse è già salvata, controlla nella casa.',
	},
	removeUnconfirmed: {
		title: 'Forse già eliminata',
		detail: 'La voce forse è già eliminata, controlla nella casa.',
	},
	updateUnconfirmed: {
		title: 'Forse già modificata',
		detail: 'La modifica forse è già salvata, controlla nella casa.',
	},
} satisfies Catalog<typeof de>;
