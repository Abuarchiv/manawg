export default {
	fallback: {
		wgName: 'deiner WG',
		someone: 'Jemand',
		expense: 'eine Ausgabe',
		fixedCostTemplate: 'Eine Fixkosten-Vorlage',
		creditor: 'jemandem',
		task: 'Eine Aufgabe',
		shoppingItem: 'etwas',
		event: 'Termin',
		supply: 'Vorrat',
		post: 'Beitrag',
		newMessage: 'Neue Nachricht',
		newReply: 'Neue Antwort',
		newMention: 'Neue Erwähnung',
		soon: 'demnächst',
	},
	eventTime: {
		allDay: '{date} (ganztägig)',
	},
	test: {
		title: 'ManaWG Test',
		body: 'Benachrichtigungen funktionieren für {wgName}.',
	},
	choreReminder: {
		title: 'Erinnerung',
		sinceDay: '{actorName} erinnert dich: {title} ist seit {day} dran.',
		sinceDate: '{actorName} erinnert dich: {title} ist seit dem {date} dran.',
	},
	expenseCreated: {
		title: 'Neue Ausgabe',
		body: '{actorName} hat in {wgName} {title} für {amount} eingetragen.',
	},
	expenseUpdated: {
		title: 'Ausgabe geändert',
		share: '{actorName} hat {title} geändert: dein Anteil {from} → {to}',
		same: '{actorName} hat {title} geändert. Dein Anteil bleibt bei {amount}.',
	},
	expenseDeleted: {
		title: 'Ausgabe gelöscht',
		debtor: '{actorName} hat {title} gelöscht. Du schuldest {amount} weniger.',
		payer: '{actorName} hat {title} gelöscht. Dir werden {amount} weniger geschuldet.',
	},
	recurringCharged: {
		title: 'Fixkosten eingetragen',
		body: 'Fixkosten eingetragen: {description} {amount}',
	},
	expenseReminder: {
		title: 'Erinnerung',
		body: 'Noch offen bei {creditor}: {amount}.',
		bodyAged:
			'Noch offen bei {creditor}: {amount}, seit {days, plural, one {einem Tag} other {{days, number, ::group-off} Tagen}}.',
	},
	debtSettled: {
		title: 'Ausgleich eingetragen',
		received: '{actorName} hat den Eingang von {amount} von dir bestätigt.',
		paid: '{actorName} hat {amount} an dich beglichen. Stimmt das nicht, markiere den Anteil in der Ausgabe wieder als offen.',
		paidCash:
			'{actorName} hat {amount} an dich beglichen. Stimmt das nicht, storniere die Zahlung unter Geld > Barzahlungen.',
	},
	paymentVoided: {
		title: 'Barzahlung storniert',
		body: '{actorName} hat die Barzahlung über {amount} storniert. Der Betrag ist wieder offen.',
	},
	importCompleted: {
		title: 'Import abgeschlossen',
		body: '{actorName} hat {inserted, plural, one {{inserted, number, ::group-off} Ausgabe} other {{inserted, number, ::group-off} Ausgaben}} in {wgName} importiert.',
	},
	announcementPosted: {
		title: 'Neue Pinnwand-Nachricht',
		body: '{actorName} in {wgName}: {title}',
	},
	announcementCommented: {
		title: 'Neue Antwort',
		body: '{actorName} hat auf der Pinnwand geantwortet: {title}',
	},
	announcementResolved: {
		title: 'Pinnwand geklärt',
		body: '{actorName} hat einen Beitrag als geklärt markiert: {title}',
	},
	memberJoined: {
		title: 'Neu in deiner WG',
		body: '{actorName} ist {wgName} beigetreten.',
	},
	choreDue: {
		title: 'Putzplan',
		today: '{title} ist heute in {wgName} fällig.',
		tomorrow: '{title} ist morgen in {wgName} fällig.',
		onDate: '{title} ist am {date} in {wgName} fällig.',
		overdue:
			'{title} ist in {wgName} seit {days, plural, one {{days, number, ::group-off} Tag} other {{days, number, ::group-off} Tagen}} offen.',
		unassigned: 'Niemand ist zuständig.',
		many: 'Offen für dich: {titles}',
		manyOpen: 'Offen in {wgName}: {titles}.',
	},
	shoppingAdded: {
		title: 'Einkaufsliste',
		body: '{actorName} hat {title} in {wgName} hinzugefügt.',
		bodyMany:
			'{actorName} hat {count, plural, one {1 Artikel} other {{count, number, ::group-off} Artikel}} zur Einkaufsliste hinzugefügt.',
	},
	shoppingTrip: {
		title: 'Einkaufsliste',
		body: '{actorName} geht einkaufen. {count, plural, one {1 Sache steht} other {{count, number, ::group-off} Sachen stehen}} drauf. Fehlt noch etwas?',
	},
	eventCreated: {
		title: 'Neuer Termin',
		body: '{actorName} hat in {wgName} „{title}“ am {when} eingetragen.',
	},
	eventMoved: {
		title: 'Termin verschoben',
		series: '{actorName} hat die Terminserie „{title}“ in {wgName} verschoben.',
		single: '{actorName} hat „{title}“ in {wgName} auf den {when} verschoben.',
	},
	eventCancelled: {
		title: 'Termin abgesagt',
		series: '{actorName} hat die Terminserie „{title}“ in {wgName} abgesagt.',
		single: '{actorName} hat „{title}“ am {when} in {wgName} abgesagt.',
	},
	eventUpcoming: {
		title: 'Termin morgen',
		allDay: 'Morgen in {wgName}: „{title}“ am {when}.',
		timed: 'Morgen in {wgName}: „{title}“ am {when}.',
	},
	eventToday: {
		title: 'Termin heute',
		allDay: 'Heute in {wgName}: „{title}“ ist ganztägig.',
		ongoing: 'Heute in {wgName}: „{title}“ läuft noch.',
		timed: 'Heute in {wgName}: „{title}“ am {when}.',
	},
	lowStock: {
		title: 'Vorrat bald leer',
		body: 'Bald leer: {itemName} in {wgName}.',
		bodyDetail: 'Bald leer: {itemName} ({quantity} von {threshold}) in {wgName}.',
	},
	chatMessage: {
		title: 'Chat in {wgName}',
		body: '{sender}: {preview}',
	},
	chatMention: {
		title: '{sender} hat dich erwähnt',
		body: '{sender} hat dich erwähnt: {preview}',
	},
} as const;
