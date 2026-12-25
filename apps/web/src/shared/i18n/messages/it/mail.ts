import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'Se il pulsante non funziona: {url}',
		legalNotice: 'Note legali',
		privacy: 'Informativa sulla privacy',
		changeSettings: 'Modifica impostazioni',
		unsubscribe: 'Disattiva',
	},
	welcome: {
		subject: 'Ti diamo il benvenuto in ManaWG',
		preheader: 'Tre passi e la vostra casa è pronta.',
		title: 'Il tuo account è pronto.',
		intro:
			'{named, select, yes {Ciao {firstName}. } other {}}ManaWG riunisce in un unico posto spese, piano pulizie, spesa ed eventi per tutta la casa.',
		stepCreate: 'Crea una casa o entra con un invito',
		stepInvite: 'Invita i coinquilini',
		stepFirstExpense: 'Aggiungi la prima spesa',
		button: 'Configura la casa',
		footer: 'Ricevi questa e-mail perché hai creato un account ManaWG.',
	},
	invitation: {
		subject: '{inviter} ti invita nella casa {wgName}',
		title: '{inviter} ti invita nella casa {wgName}.',
		eyebrow: 'Invito',
		preheader:
			'{count, plural, one {Una persona ne fa già parte.} other {# persone ne fanno già parte.}}',
		captionOne: '{name} ne fa già parte.',
		captionMany: '{names} ne fanno già parte.',
		captionMore:
			'{count, plural, one {{names} e un’altra persona ne fanno già parte.} other {{names} e altre # persone ne fanno già parte.}}',
		button: 'Accetta l’invito',
		footer:
			'Il link è valido per {days, plural, one {# giorno} other {# giorni}}. {inviter} ha inserito il tuo indirizzo. Non lo conserviamo oltre questa e-mail.',
	},
	reminder: {
		subject: '{amount} a {creditor}, ancora da saldare',
		title: 'Ancora da saldare con {creditor}.',
		amountLabel: 'Importo da saldare',
		age: '{days, plural, =0 {Da saldare da oggi.} one {Da saldare da un giorno.} other {Da saldare da # giorni.}}',
		netted:
			'Le voci più recenti. I pagamenti e le spese in senso opposto sono già compensati nell’importo qui sopra.',
		oneClick: 'Dopo aver pagato, registra il pagamento nell’app. {creditor} lo vede subito.',
		button: 'Apri Spese',
		footer:
			'La stessa persona può inviarti un promemoria al massimo ogni due giorni, e solo se li hai attivati.',
	},
	secondMember: {
		subject: '{name} ora fa parte di {wgName}',
		preheader: 'Ora siete in due.',
		title: '{name} ora fa parte di {wgName}.',
		body: 'Da adesso potete gestire insieme spese, piano pulizie e lista della spesa.',
		button: 'Apri la casa',
		footer: 'Questa e-mail arriva una sola volta, quando nella tua casa entra la seconda persona.',
	},
	soloInvite: {
		subject: 'In {wgName} ci sei ancora solo tu',
		preheader: 'Basta un link e i coinquilini entrano.',
		eyebrow: 'Invita',
		title: 'In {wgName} per ora ci sei solo tu.',
		body: 'Condividi il link di invito dall’app con WhatsApp, Signal o e-mail, così ognuno inserisce le proprie spese.',
		button: 'Invita i coinquilini',
		footer: 'Questa e-mail arriva una sola volta, un giorno dopo la creazione della casa.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} aspetta ancora i tuoi coinquilini',
		preheader: 'Con un tocco si apre WhatsApp con l’invito pronto.',
		title: 'In {wgName} ci sei ancora solo tu.',
		body: 'ManaWG funziona solo con i coinquilini: per spese e piano pulizie bisogna essere almeno in due. Il pulsante apre WhatsApp con un messaggio pronto e il tuo link di invito.',
		link: 'Preferisci Signal o l’e-mail? Invia questo link: {url}',
		button: 'Invita su WhatsApp',
		openFlat: 'Apri la casa',
		footer: 'Questo è il secondo e ultimo promemoria su questa casa.',
	},
	accountDeleted: {
		subject: 'Il tuo account è stato eliminato',
		preheader: 'Il tuo accesso è stato rimosso.',
		title: 'Il tuo account è stato eliminato.',
		removed:
			'Il tuo accesso e le tue iscrizioni push e calendario sono stati rimossi. Il tuo nome resta nelle voci precedenti della casa, così gli importi continuano a tornare per gli altri.',
		thanks: 'Grazie per il tempo trascorso insieme. Puoi creare un nuovo account quando vuoi.',
		footer: 'Questa è l’ultima e-mail che riceverai da noi.',
	},
	moveOut: {
		subject: 'La tua uscita da {wgName}',
		preheaderOpen: 'I tuoi importi da saldare al momento dell’uscita.',
		preheaderSettled: 'È tutto saldato.',
		title: 'Hai lasciato {wgName}.',
		intro:
			'Ecco il riepilogo finale di {wgName}. Le tue voci restano nella casa, così gli importi continuano a tornare per tutti gli altri.',
		settled: 'Non hai importi da saldare. È tutto saldato.',
		row: '{direction, select, owes {A {name}} other {Da {name}}}',
		settleUp:
			'Salda direttamente con i coinquilini. Se serve, un admin della casa può riammetterti.',
		footer: 'Questa e-mail arriva una sola volta, quando lasci una casa.',
	},
	statement: {
		subject: 'Il riepilogo di {month} è pronto',
		title: 'Il riepilogo di {month} è pronto.',
		preheader:
			'{people, plural, one {# persona} other {# persone}}, {expenses, plural, one {# spesa} other {# spese}}, {status, select, settled {tutto saldato} owed {ti devono {amount}} multiple {importi da saldare in più valute} other {devi {amount}}}.',
		segmentSettled: 'Tutto saldato',
		segmentOwed: 'Ti devono',
		segmentOwes: 'Devi',
		openAsOf: 'Da saldare, situazione: {date}',
		total: 'Totale',
		expenses: 'Spese',
		share: 'La tua quota',
		transferFrom: 'da {name}',
		transferTo: 'a {name}',
		viewStatement: 'Vedi il riepilogo',
		attached: 'Il riepilogo è allegato in PDF.',
		cadence: 'Una volta al mese, il giorno 1.',
	},
} satisfies Catalog<typeof de>;
