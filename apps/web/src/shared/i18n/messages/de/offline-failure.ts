/** Why a queued offline action could not be sent: a title and a detail per cause. */
export default {
	noConnection: {
		title: 'Keine Verbindung',
		detail: 'Wird gesendet, sobald du wieder Internet hast.',
	},
	rateLimited: {
		title: 'Kurz warten',
		detail: 'Gerade war es zu viel auf einmal, gleich wird es noch mal versucht.',
	},
	tooLarge: {
		title: 'Zu groß',
		detail: 'Das Foto oder der Text ist zu groß.',
	},
	accessMissing: {
		title: 'Kein Zugriff',
		detail: 'Du hast gerade keinen Zugriff auf diese WG.',
	},
	sessionExpired: {
		title: 'Abgemeldet',
		detail: 'Melde dich an, dann wird es gesendet.',
	},
	targetGone: {
		title: 'Nicht mehr da',
		detail: 'Den Eintrag gibt es in der WG nicht mehr.',
	},
	serverNotReady: {
		title: 'Gerade nicht erreichbar',
		detail: 'ManaWG ist gerade nicht erreichbar, gleich wird es noch mal versucht.',
	},
	syncFailed: {
		title: 'Nicht gesendet',
		detail: 'Das hat nicht geklappt, später wird es noch mal versucht.',
	},
	rejected: {
		title: 'Nicht angenommen',
		detail: 'So wurde der Eintrag nicht angenommen.',
	},
	maintenance: {
		title: 'Wartung',
		detail: 'ManaWG wird gerade gewartet, danach wird es gesendet.',
	},
	memberInvalid: {
		title: 'Nicht mehr in der WG',
		detail: 'Du bist nicht mehr in dieser WG.',
	},
	movedOut: {
		title: 'Ausgezogen',
		detail: 'Du bist in dieser WG als ausgezogen eingetragen.',
	},
	memberInAction: {
		title: 'Jemand ist ausgezogen',
		detail: 'Jemand aus dem Eintrag ist nicht mehr in der WG.',
	},
	flatLinkInvalid: {
		title: 'Link ungültig',
		detail: 'Der Link zu dieser WG gilt nicht mehr.',
	},
	templateMissing: {
		title: 'Fixkosten gelöscht',
		detail: 'Diese Fixkosten gibt es nicht mehr.',
	},
	recurringPaused: {
		title: 'Fixkosten pausiert',
		detail: 'Diese Fixkosten sind inzwischen pausiert.',
	},
	shoppingMissing: {
		title: 'Nicht mehr auf der Liste',
		detail: 'Das steht nicht mehr auf der Einkaufsliste.',
	},
	templateChanged: {
		title: 'Fixkosten geändert',
		detail: 'Jemand hat diese Fixkosten inzwischen geändert.',
	},
	shoppingChanged: {
		title: 'Einkauf geändert',
		detail: 'Jemand hat das auf der Einkaufsliste inzwischen geändert.',
	},
	choreChanged: {
		title: 'Aufgabe geändert',
		detail: 'Die Aufgabe ist inzwischen erledigt oder jemand anderes ist dran.',
	},
	choreMissing: {
		title: 'Aufgabe gelöscht',
		detail: 'Die Aufgabe steht nicht mehr im Putzplan.',
	},
	expenseChanged: {
		title: 'Ausgabe geändert',
		detail: 'Jemand hat die Ausgabe inzwischen geändert.',
	},
	expenseSettled: {
		title: 'Schon ausgeglichen',
		detail: 'Ein Teil der Ausgabe ist schon ausgeglichen.',
	},
	recurringAdvanced: {
		title: 'Schon eingetragen',
		detail: 'Diese Fixkosten stehen schon in den Ausgaben.',
	},
	expenseMissing: {
		title: 'Ausgabe gelöscht',
		detail: 'Die Ausgabe gibt es nicht mehr.',
	},
	splitMissing: {
		title: 'Anteil gelöscht',
		detail: 'Den Anteil gibt es nicht mehr.',
	},
	imageInvalid: {
		title: 'Foto prüfen',
		detail: 'Das Foto lässt sich nicht hochladen.',
	},
	amountInvalid: {
		title: 'Betrag prüfen',
		detail: 'Der Betrag passt nicht.',
	},
	currencyInvalid: {
		title: 'Währung prüfen',
		detail: 'Diese Währung geht hier nicht.',
	},
	splitsInvalid: {
		title: 'Aufteilung prüfen',
		detail: 'Die Aufteilung passt nicht zum Betrag.',
	},
	entryInvalid: {
		title: 'Eintrag prüfen',
		detail: 'Im Eintrag fehlt etwas oder etwas passt nicht.',
	},
	kindInvalid: {
		title: 'Kategorie prüfen',
		detail: 'Diese Kategorie gibt es an der Pinnwand nicht.',
	},
	sourceInvalid: {
		title: 'Link prüfen',
		detail: 'Der Link im Beitrag gilt nicht mehr.',
	},
	quantityInvalid: {
		title: 'Menge prüfen',
		detail: 'Die Menge ist zu lang.',
	},
	dateInvalid: {
		title: 'Datum prüfen',
		detail: 'Das Datum passt nicht.',
	},
	absenceOverlaps: {
		title: 'Schon abwesend',
		detail: 'In dieser Zeit ist die Person schon als abwesend eingetragen.',
	},
	actionInvalid: {
		title: 'Eintrag prüfen',
		detail: 'Der Eintrag passt nicht mehr zur neuen App-Version, trag ihn noch mal ein.',
	},
	targetInvalid: {
		title: 'Eintrag prüfen',
		detail: 'Der Eintrag dazu wurde nicht gefunden.',
	},
	statusInvalid: {
		title: 'Status prüfen',
		detail: 'Das Abhaken hat nicht geklappt.',
	},
	intervalInvalid: {
		title: 'Abstand prüfen',
		detail: 'Der Abstand zwischen den Terminen passt nicht.',
	},
	reasonInvalid: {
		title: 'Grund prüfen',
		detail: 'Der Grund ist zu lang.',
	},
	choreIncomplete: {
		title: 'Vielleicht schon abgehakt',
		detail: 'Die Aufgabe ist vielleicht schon abgehakt, sieh im Putzplan nach.',
	},
	expenseIncomplete: {
		title: 'Vielleicht schon gespeichert',
		detail: 'Die Ausgabe ist vielleicht schon gespeichert, sieh bei den Ausgaben nach.',
	},
	saveUnconfirmed: {
		title: 'Vielleicht schon gespeichert',
		detail: 'Der Eintrag ist vielleicht schon gespeichert, sieh in der WG nach.',
	},
	removeUnconfirmed: {
		title: 'Vielleicht schon gelöscht',
		detail: 'Der Eintrag ist vielleicht schon gelöscht, sieh in der WG nach.',
	},
	updateUnconfirmed: {
		title: 'Vielleicht schon geändert',
		detail: 'Die Änderung ist vielleicht schon gespeichert, sieh in der WG nach.',
	},
} as const;
