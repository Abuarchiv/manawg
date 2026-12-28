import type { Catalog } from '../catalog';
import type de from '../de/push';

export default {
	fallback: {
		wgName: 'je huis',
		someone: 'Iemand',
		expense: 'een uitgave',
		fixedCostTemplate: 'Een sjabloon voor vaste lasten',
		creditor: 'iemand',
		task: 'Een taak',
		shoppingItem: 'iets',
		event: 'Afspraak',
		supply: 'Voorraadartikel',
		post: 'Bericht',
		newMessage: 'Nieuw bericht',
		newReply: 'Nieuw antwoord',
		newMention: 'Nieuwe vermelding',
		soon: 'binnenkort',
	},
	eventTime: {
		allDay: '{date} (hele dag)',
	},
	test: {
		title: 'ManaWG-test',
		body: 'Meldingen werken voor {wgName}.',
	},
	choreReminder: {
		title: 'Herinnering',
		sinceDay: '{actorName} herinnert je: {title} staat sinds {day} open.',
		sinceDate: '{actorName} herinnert je: {title} staat sinds {date} open.',
	},
	expenseCreated: {
		title: 'Nieuwe uitgave',
		body: '{actorName} heeft {title} voor {amount} ingevoerd in {wgName}.',
	},
	expenseUpdated: {
		title: 'Uitgave gewijzigd',
		share: '{actorName} heeft {title} gewijzigd: jouw deel {from} → {to}',
		same: '{actorName} heeft {title} gewijzigd. Jouw deel blijft {amount}.',
	},
	expenseDeleted: {
		title: 'Uitgave verwijderd',
		debtor: '{actorName} heeft {title} verwijderd. Je moet {amount} minder betalen.',
		payer: '{actorName} heeft {title} verwijderd. Je krijgt {amount} minder.',
	},
	recurringCharged: {
		title: 'Nieuwe vaste last ingevoerd',
		body: 'Nieuwe vaste last ingevoerd: {description} {amount}',
	},
	expenseReminder: {
		title: 'Herinnering',
		body: '{amount} aan {creditor}, staat nog open.',
		bodyAged:
			'{amount} aan {creditor}, staat al {days, plural, one {een dag} other {{days, number, ::group-off} dagen}} open.',
	},
	debtSettled: {
		title: 'Vereffening ingevoerd',
		received: '{actorName} heeft bevestigd {amount} van je te hebben ontvangen.',
		paid: '{actorName} heeft je {amount} betaald. Klopt dat niet, markeer het aandeel in de uitgave dan weer als open.',
		paidCash:
			'{actorName} heeft je {amount} betaald. Klopt dat niet, draai de betaling dan terug onder Geld > Contante betalingen.',
	},
	paymentVoided: {
		title: 'Contante betaling teruggedraaid',
		body: '{actorName} heeft de contante betaling van {amount} teruggedraaid. Het bedrag staat weer open.',
	},
	importCompleted: {
		title: 'Import voltooid',
		body: '{actorName} heeft {inserted, plural, one {{inserted, number, ::group-off} uitgave} other {{inserted, number, ::group-off} uitgaven}} geïmporteerd in {wgName}.',
	},
	announcementPosted: {
		title: 'Nieuw bericht op het prikbord',
		body: '{actorName} in {wgName}: {title}',
	},
	announcementCommented: {
		title: 'Nieuw antwoord',
		body: '{actorName} heeft op het prikbord geantwoord: {title}',
	},
	announcementResolved: {
		title: 'Bericht op het prikbord opgelost',
		body: '{actorName} heeft een bericht als opgelost gemarkeerd: {title}',
	},
	memberJoined: {
		title: 'Nieuwe huisgenoot',
		body: '{actorName} is lid geworden van {wgName}.',
	},
	choreDue: {
		title: 'Schoonmaakrooster',
		today: '{title} staat vandaag gepland in {wgName}.',
		tomorrow: '{title} staat morgen gepland in {wgName}.',
		onDate: '{title} staat op {date} gepland in {wgName}.',
		overdue:
			'{title} staat in {wgName} al {days, plural, one {{days, number, ::group-off} dag} other {{days, number, ::group-off} dagen}} open.',
		unassigned: 'Aan niemand toegewezen.',
		many: 'Open voor jou: {titles}',
		manyOpen: 'Open in {wgName}: {titles}.',
	},
	shoppingAdded: {
		title: 'Boodschappenlijst',
		body: '{actorName} heeft {title} op de boodschappenlijst van {wgName} gezet.',
		bodyMany:
			'{actorName} heeft {count, plural, one {1 artikel} other {{count, number, ::group-off} artikelen}} op de boodschappenlijst gezet.',
	},
	shoppingTrip: {
		title: 'Boodschappenlijst',
		body: '{actorName} gaat boodschappen doen. Er {count, plural, one {staat 1 ding} other {staan {count, number, ::group-off} dingen}} op de lijst. Ontbreekt er nog iets?',
	},
	eventCreated: {
		title: 'Nieuwe afspraak',
		body: '{actorName} heeft “{title}” toegevoegd in {wgName}: {when}.',
	},
	eventMoved: {
		title: 'Afspraak verplaatst',
		series: '{actorName} heeft de terugkerende afspraak “{title}” in {wgName} verplaatst.',
		single: '{actorName} heeft “{title}” in {wgName} verplaatst naar {when}.',
	},
	eventCancelled: {
		title: 'Afspraak afgezegd',
		series: '{actorName} heeft de terugkerende afspraak “{title}” in {wgName} afgezegd.',
		single: '{actorName} heeft “{title}” ({when}) in {wgName} afgezegd.',
	},
	eventUpcoming: {
		title: 'Afspraak morgen',
		allDay: 'Morgen in {wgName}: “{title}” op {when}.',
		timed: 'Morgen in {wgName}: “{title}”, {when}.',
	},
	eventToday: {
		title: 'Afspraak vandaag',
		allDay: 'Vandaag in {wgName}: “{title}” duurt de hele dag.',
		ongoing: 'Vandaag in {wgName}: “{title}” is nog bezig.',
		timed: 'Vandaag in {wgName}: “{title}”, {when}.',
	},
	lowStock: {
		title: 'Voorraad raakt op',
		body: 'Bijna op in {wgName}: {itemName}.',
		bodyDetail: 'Bijna op in {wgName}: {itemName} ({quantity} van {threshold}).',
	},
	chatMessage: {
		title: 'Chat in {wgName}',
		body: '{sender}: {preview}',
	},
	chatMention: {
		title: '{sender} heeft je genoemd',
		body: '{sender} heeft je genoemd: {preview}',
	},
} satisfies Catalog<typeof de>;
