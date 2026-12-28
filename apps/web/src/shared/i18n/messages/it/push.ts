import type { Catalog } from '../catalog';
import type de from '../de/push';

export default {
	fallback: {
		wgName: 'casa tua',
		someone: 'Qualcuno',
		expense: 'una spesa',
		fixedCostTemplate: 'Un modello di spesa fissa',
		creditor: 'qualcuno',
		task: 'Un compito',
		shoppingItem: 'qualcosa',
		event: 'Evento',
		supply: 'Scorta',
		post: 'Post',
		newMessage: 'Nuovo messaggio',
		newReply: 'Nuova risposta',
		newMention: 'Nuova menzione',
		soon: 'a breve',
	},
	eventTime: {
		allDay: '{date} (tutto il giorno)',
	},
	test: {
		title: 'Prova di ManaWG',
		body: 'Le notifiche funzionano per {wgName}.',
	},
	choreReminder: {
		title: 'Promemoria',
		sinceDay: '{actorName} ti ricorda: {title} è in sospeso da {day}.',
		sinceDate: '{actorName} ti ricorda: {title} è in sospeso (scadenza: {date}).',
	},
	expenseCreated: {
		title: 'Nuova spesa',
		body: '{actorName} ha aggiunto {title} per {amount} in {wgName}.',
	},
	expenseUpdated: {
		title: 'Spesa modificata',
		share: '{actorName} ha modificato {title}: la tua quota {from} → {to}',
		same: '{actorName} ha modificato {title}. La tua quota resta {amount}.',
	},
	expenseDeleted: {
		title: 'Spesa eliminata',
		debtor: '{actorName} ha eliminato {title}. Devi {amount} in meno.',
		payer: '{actorName} ha eliminato {title}. Ti devono {amount} in meno.',
	},
	recurringCharged: {
		title: 'Nuovo addebito di spesa fissa',
		body: 'Nuovo addebito di spesa fissa: {description} {amount}',
	},
	expenseReminder: {
		title: 'Promemoria',
		body: '{amount} a {creditor}, ancora da saldare.',
		bodyAged:
			'{amount} a {creditor}, da saldare da {days, plural, one {un giorno} other {{days, number, ::group-off} giorni}}.',
	},
	debtSettled: {
		title: 'Saldo registrato',
		received: '{actorName} ha confermato di aver ricevuto {amount} da te.',
		paid: '{actorName} ti ha pagato {amount}. Se non è così, apri la spesa e segna di nuovo la quota da saldare.',
		paidCash:
			'{actorName} ti ha pagato {amount}. Se non è così, storna il pagamento in Soldi > Pagamenti in contanti.',
	},
	paymentVoided: {
		title: 'Pagamento in contanti stornato',
		body: '{actorName} ha stornato il pagamento in contanti di {amount}. L’importo è di nuovo da saldare.',
	},
	importCompleted: {
		title: 'Importazione completata',
		body: '{actorName} ha importato {inserted, plural, one {{inserted, number, ::group-off} spesa} other {{inserted, number, ::group-off} spese}} in {wgName}.',
	},
	announcementPosted: {
		title: 'Nuovo post in bacheca',
		body: '{actorName} in {wgName}: {title}',
	},
	announcementCommented: {
		title: 'Nuova risposta',
		body: '{actorName} ha risposto in bacheca: {title}',
	},
	announcementResolved: {
		title: 'Post in bacheca risolto',
		body: '{actorName} ha segnato un post come risolto: {title}',
	},
	memberJoined: {
		title: 'Nuovo arrivo in casa',
		body: '{actorName} ora fa parte di {wgName}.',
	},
	choreDue: {
		title: 'Piano pulizie',
		today: '{title} scade oggi in {wgName}.',
		tomorrow: '{title} scade domani in {wgName}.',
		onDate: '{title} in {wgName}, scadenza: {date}.',
		overdue:
			'{title} è in sospeso in {wgName} da {days, plural, one {{days, number, ::group-off} giorno} other {{days, number, ::group-off} giorni}}.',
		unassigned: 'Nessuno ha questo turno.',
		many: 'In sospeso per te: {titles}',
		manyOpen: 'In sospeso in {wgName}: {titles}.',
	},
	shoppingAdded: {
		title: 'Lista della spesa',
		body: '{actorName} ha aggiunto {title} alla lista della spesa di {wgName}.',
		bodyMany:
			'{actorName} ha aggiunto {count, plural, one {1 articolo} other {{count, number, ::group-off} articoli}} alla lista della spesa.',
	},
	shoppingTrip: {
		title: 'Lista della spesa',
		body: '{actorName} va a fare la spesa. {count, plural, one {C’è 1 cosa} other {Ci sono {count, number, ::group-off} cose}} in lista. Manca qualcosa?',
	},
	eventCreated: {
		title: 'Nuovo evento',
		body: '{actorName} ha aggiunto «{title}» in {wgName} ({when}).',
	},
	eventMoved: {
		title: 'Evento spostato',
		series: '{actorName} ha spostato l’evento ricorrente «{title}» in {wgName}.',
		single: '{actorName} ha spostato «{title}» in {wgName}. Nuova data: {when}.',
	},
	eventCancelled: {
		title: 'Evento annullato',
		series: '{actorName} ha annullato l’evento ricorrente «{title}» in {wgName}.',
		single: '{actorName} ha annullato «{title}» ({when}) in {wgName}.',
	},
	eventUpcoming: {
		title: 'Evento domani',
		allDay: 'Domani in {wgName}: «{title}» ({when}).',
		timed: 'Domani in {wgName}: «{title}», {when}.',
	},
	eventToday: {
		title: 'Evento oggi',
		allDay: 'Oggi in {wgName}: «{title}» dura tutto il giorno.',
		ongoing: 'Oggi in {wgName}: «{title}» è ancora in corso.',
		timed: 'Oggi in {wgName}: «{title}», {when}.',
	},
	lowStock: {
		title: 'Scorta in esaurimento',
		body: 'Sta per finire in {wgName}: {itemName}.',
		bodyDetail: 'Sta per finire in {wgName}: {itemName} ({quantity} di {threshold}).',
	},
	chatMessage: {
		title: 'Chat in {wgName}',
		body: '{sender}: {preview}',
	},
	chatMention: {
		title: '{sender} ti menziona',
		body: '{sender} ti menziona: {preview}',
	},
} satisfies Catalog<typeof de>;
