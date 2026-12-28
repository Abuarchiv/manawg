import type { Catalog } from '../catalog';
import type de from '../de/expenses-import';

export default {
	title: 'Importa spese',
	shortTitle: 'Importa',
	back: 'Torna alle spese',
	stepOf: 'Passaggio {step} di 5',
	progressAria: 'Importazione: passaggio {step} di 5',
	boundary: {
		title: 'Al momento l’importazione non si carica',
	},
	actions: {
		back: 'Indietro',
		next: 'Continua',
		import: 'Importa {count, plural, one {# spesa} other {# spese}}',
		importing: 'Importazione…',
		toExpenses: 'Vai alle spese',
		again: 'Importa di nuovo',
	},
	source: {
		heading: 'Da dove arrivano le spese?',
		hint: 'Esporta da lì il vostro gruppo come file. Il file si sceglie al passaggio successivo.',
		splitwise: { title: 'Splitwise', hint: 'File CSV' },
		splid: { title: 'Splid', hint: 'File CSV' },
		tricount: { title: 'Tricount', hint: 'Salva il foglio di calcolo come CSV' },
		settleup: { title: 'Settle Up', hint: 'File CSV' },
		screenshot: { title: 'Foto o screenshot', hint: 'Ricevuta o elenco' },
	},
	input: {
		headingImage: 'Quale immagine?',
		headingFile: 'File da {source}',
		screenshot: {
			ariaLabel: 'Scegli screenshot',
			fallback: 'Scegli immagine',
			hint: 'Foto o screenshot fino a 10 MB, solo importi in euro',
			change: 'Scegli un’altra immagine',
			running: 'Lettura dell’immagine in corso. Può richiedere fino a 30 secondi.',
			summary: 'Controlla o correggi il risultato',
			label: 'Dati riconosciuti',
			placeholder: 'Controlla e correggi qui il risultato',
		},
		csv: {
			ariaLabel: 'Scegli file CSV',
			fallback: 'Scegli file',
			hint: 'File di esportazione fino a 5 MB',
			change: 'Scegli un altro file',
			summary: 'Oppure incolla il contenuto',
			label: 'Contenuto dell’esportazione',
			placeholder: 'Incolla qui il contenuto della tua esportazione',
		},
		errors: {
			imageTooLarge: 'L’immagine è troppo grande (max 10 MB).',
			csvTooLarge: 'Il file CSV è troppo grande (max 5 MB).',
			fileUnreadable: 'Impossibile leggere il file. Sceglilo di nuovo.',
			ocrNeedsReload:
				'Impossibile caricare il riconoscimento del testo. Controlla la connessione a Internet e ricarica la pagina prima di riprovare.',
			ocrInit:
				'Impossibile avviare il riconoscimento del testo. Controlla la connessione a Internet e riprova.',
			ocrFailed: 'Riconoscimento del testo non riuscito. Prova con un’immagine più nitida.',
		},
	},
	mapping: {
		heading: 'Chi è chi?',
		open: 'Abbina i nomi ancora mancanti.',
		fuzzy: 'Alcuni nomi sono stati abbinati solo per somiglianza. Controllali.',
		allRecognised: 'Tutti i nomi sono stati riconosciuti automaticamente. Controllali.',
		noNames: 'Nessun nome trovato.',
		suggestion: 'Suggerimento, controlla',
		selectAria: 'Scegli il membro per {name}',
		unassigned: 'Abbina',
		skip: 'Escludi',
		skipHint:
			'Le spese con {name} non vengono importate, per esempio perché non abita più in casa.',
		required: 'Scegli un membro della casa.',
		shared: '{member} ha già l’abbinamento con {other}. Entrambe le quote vanno a {member}.',
	},
	preview: {
		heading: 'È tutto giusto?',
		selected: 'Spese: {count} di {total}',
		hint: 'Controlla importi e quote. Togli la spunta alle voci che non vuoi.',
		skipDuplicates: 'Salta i duplicati',
		skipDuplicatesHint: 'Stessa data, descrizione, importo e pagante.',
		listAria: 'Anteprima dell’importazione',
		entryAria: 'Importa la voce {number}',
		paidBy: 'pagata da {name}',
		splitAria: 'Divisione',
		each: '{amount} a testa',
		rejectedTitle:
			'{count, plural, one {Impossibile leggere # riga} other {Impossibile leggere # righe}}',
		rejectedDetails: 'Mostra dettagli',
		rejectedRow: 'Riga {line}: {description} ({reason})',
	},
	result: {
		heading:
			'{count, plural, =0 {Nessuna spesa importata} one {# spesa importata} other {# spese importate}}',
		skipped: '{count, plural, one {# voce saltata} other {# voci saltate}}',
		warningFailed:
			'L’importazione è stata salvata, ma non è stato possibile avvisare tutta la casa.',
		warningUnknown:
			'L’importazione è stata salvata, ma non è stato possibile confermare l’invio dell’avviso alla casa.',
		rejectedTitle: 'Voci non importate',
		rejectedEntry: 'Voce {number}',
	},
	leave: {
		title: 'Scartare i dati dell’importazione?',
		description:
			'I dati e gli abbinamenti inseriti finora andranno persi. Non viene importata nessuna nuova spesa.',
		keep: 'Continua a modificare',
		discard: 'Scarta',
	},
	history: {
		title: 'Importazioni precedenti',
		loadFailed: 'Impossibile caricare le importazioni precedenti.',
		splitwise: 'Splitwise',
		splid: 'Splid',
		tricount: 'Tricount',
		settleup: 'Settle Up',
		screenshot: 'Screenshot',
		other: 'Importazione',
		description: '{source}, {date}',
		entry: '{count, plural, one {# spesa} other {# spese}}, {date}',
		by: 'da {author}',
	},
	undo: {
		button: 'Annulla importazione',
		title: 'Annullare l’importazione?',
		body: 'Tutte le spese di questa importazione vengono rimosse.',
		confirm: 'Rimuovi',
		actionsAria: 'Altre azioni: importazione {description}',
		cancel: 'Indietro',
		doneTitle: 'Importazione annullata',
		removed: '{count, plural, one {# spesa rimossa} other {# spese rimosse}}',
		doneUnknown: 'Importazione annullata.',
		done: 'Importazione annullata: {count, plural, one {# spesa rimossa} other {# spese rimosse}}.',
		errors: {
			settled:
				'Alcune quote di questa importazione sono già pagate. Se le spese sono sbagliate, rimuovile una alla volta.',
			notOwner: 'Solo chi ha fatto l’importazione, o un admin, può annullarla.',
			notFound: 'Questa importazione non esiste più.',
			fallback: 'Impossibile annullare l’importazione.',
		},
	},
	errors: {
		failedPreview: 'Anteprima non riuscita',
		failedImport: 'Importazione non riuscita',
		keyUnavailable: 'Impossibile inviare l’importazione in modo affidabile. Riprova.',
		rateLimited: 'Troppi tentativi di importazione. Aspetta un momento e riprova.',
		retryLater: 'Al momento non è stato possibile elaborare l’importazione. Riprova tra poco.',
		sessionExpired: 'Riapri la casa per caricare il tuo accesso come membro.',
		wgUnavailable: 'Casa non trovata. Riapri il link attuale della casa.',
		invalidShareCode: 'Il link della casa non è valido. Riapri la casa.',
		authInvalidated: 'Non risulti più membro di questa casa. Entra di nuovo nella casa.',
		memberDeactivated: 'Il tuo accesso a questa casa non è più attivo. Entra di nuovo nella casa.',
		memberNotInWg:
			'Almeno un abbinamento non appartiene più a questa casa. Controlla gli abbinamenti.',
		mappingIncomplete: 'Abbina ogni nome a un membro della casa.',
		payloadChanged: 'I dati sono cambiati dopo l’anteprima. Crea di nuovo l’anteprima.',
		payloadTooLarge:
			'Il file è troppo grande. Scegline uno più piccolo (CSV fino a 5 MB, immagine fino a 10 MB).',
		tooManyRows: 'Il file ha troppe righe (max 2.000). Dividi l’esportazione in più file.',
		emptyPayload: 'Nessuna spesa trovata. Controlla il contenuto e riprova.',
		noneFromSource: 'In questo file non ci sono spese di {source}.',
		rowsUnreadable:
			'Impossibile leggere le righe del file. Controlla data, importo e pagante nel file.',
		invalidSkipIndexes: 'La selezione non è aggiornata. Riapri l’anteprima.',
		previewHashRequired: 'Manca l’anteprima. Creala di nuovo.',
		invalidBody:
			'Impossibile leggere i dati dell’importazione. Controlla l’esportazione e riprova.',
		payerUnmapped: 'Impossibile abbinare chi ha pagato. Controlla gli abbinamenti.',
		noValidSplits: 'Nessuna divisione valida trovata. Controlla le quote.',
		splitSumMismatch: 'La somma delle quote non corrisponde al totale. Controlla il file.',
		paidByMustIncludeCaller:
			'Puoi importare solo spese che hai pagato tu o a cui partecipi. Lo storico completo della casa lo importa l’admin.',
		insertFailed: 'Impossibile salvare questa voce. Riprova.',
		importInsertFailed:
			'Al momento non è stato possibile salvare l’importazione. Riprova tra poco.',
		fallback: 'Impossibile completare l’importazione. Riprova.',
	},
	recovery: {
		mapping: 'Controlla abbinamenti',
		preview: 'Apri anteprima',
		input: 'Correggi i dati',
		retry: 'Riprova',
	},
	rejected: {
		dateInvalid: 'Data illeggibile',
		amountInvalid: 'Importo illeggibile',
		noParticipants: 'Nessuna persona coinvolta',
		payerMissing: 'Manca chi ha pagato',
		multiplePayers: 'Più paganti, inseriscila a mano',
		incomeUnsupported: 'Entrata, inseriscila a mano',
		currencyUnsupported: 'Valuta estera, si importa solo EUR',
		fallback: 'La riga non si può importare',
	},
	warnings: {
		quoted: '«{name}»',
		list: '{head}, {tail}',
		unknownColumns:
			'{count, plural, one {La colonna {columns} non è stata riconosciuta ed è stata ignorata.} other {Le colonne {columns} non sono state riconosciute e sono state ignorate.}}',
		splitsDrift:
			'La divisione differiva leggermente dal totale ed è stata corretta automaticamente.',
		splitsDiscarded:
			'La divisione personalizzata differiva troppo dal totale ed è stata scartata. L’importo è diviso in parti uguali.',
		paymentRow: 'Rimborso, non una spesa. Salta questa riga se non la vuoi nei conti.',
		ocr: 'Letto dall’immagine: controlla data, importo e pagante. La spesa viene assegnata solo a chi ha pagato, quindi non nasce nessun importo da saldare.',
		fallback: 'Controlla questa riga.',
	},
} satisfies Catalog<typeof de>;
