export default {
	page: {
		title: 'Fixkosten',
		counter: '{active, number} aktiv, {total, number} insgesamt',
		perMonth: 'Pro Monat',
		add: 'Fixkosten hinzufügen',
		skeletonLabel: 'Fixkosten werden geladen',
		loadError: {
			lead: 'Fixkosten konnten nicht geladen werden',
			retry: 'Fixkosten erneut laden',
		},
		boundary: {
			title: 'Die Fixkosten laden gerade nicht',
		},
	},
	deleteDialog: {
		title: 'Fixkosten löschen?',
		description:
			'Fixkosten „{description}“ werden gelöscht. Bereits erfasste Ausgaben bleiben erhalten.',
		cancel: 'Abbrechen',
		confirm: 'Löschen',
	},
	notice: {
		created: '{name} angelegt',
		updated: '{name} gespeichert',
		resumed: '{name} läuft weiter',
		paused: '{name} pausiert',
		undo: 'Rückgängig',
		deleted: '{name} gelöscht',
		resumeFailed: '{name} konnte nicht fortgesetzt werden',
		pauseFailed: '{name} konnte nicht pausiert werden',
		deleteFailed: '{name} konnte nicht gelöscht werden',
		keyUnavailable:
			'Die Fixkosten-Vorlage konnte nicht sicher gespeichert werden. Versuche es erneut.',
	},
	list: {
		next: 'Nächste Buchungen',
		paused: 'Pausiert',
		prorated: 'Was seltener gebucht wird, zählt oben mit seinem Monatsanteil.',
		monthlyPart:
			'{name} zählt mit {amount} pro Monat.{involved, select, yes { Davon entfallen {own} auf dich.} other {}}',
		emptyTitle: 'Noch keine Fixkosten',
		emptyHint: 'Lege an, was jeden Monat anfällt. ManaWG bucht es zum Termin als Ausgabe.',
		suggestions: 'Vorschläge',
		suggestion: {
			rent: 'Miete',
			electricity: 'Strom',
			internet: 'Internet',
			streaming: 'Netflix',
		},
	},
	row: {
		openDetails: 'Details öffnen:',
		unknownPayer: 'unbekannt',
		next: '{payer, select, you {{day} von dir} other {{day} von {name}}}',
		status: {
			pausedMovedOut: 'Pausiert, jemand ist ausgezogen',
			paused: 'Pausiert',
			notBooked: 'Wird nicht gebucht',
			overdue: '{payer}, seit {date} fällig',
		},
		you: 'Du',
		interval: '{months, plural, =1 {monatlich} =12 {jährlich} other {alle # Monate}}',
		ownShare: 'Dein Anteil {amount}',
		withoutYou: 'Ohne dich',
		movedOutPaused:
			'Pausiert, weil ein beteiligtes Mitglied ausgezogen ist. Passe die Anteile an und setze die Fixkosten dann fort.',
		movedOutBlocked:
			'Wird nicht gebucht, weil ein beteiligtes Mitglied ausgezogen ist. Passe die Anteile an oder pausiere die Fixkosten.',
		resume: 'Fortsetzen',
		pause: 'Pausieren',
		editLabel: '{description} bearbeiten',
		notAllowed:
			'Nur wer die Fixkosten angelegt hat oder Admin der WG ist, kann sie ändern, pausieren oder löschen.',
	},
	detail: {
		nextBooking: 'Nächste Buchung',
		perMonth: 'Pro Monat',
		edit: 'Bearbeiten',
		more: 'Weitere Aktionen: {description}',
	},
	modal: {
		createTitle: 'Neue Fixkosten',
		editTitle: 'Fixkosten bearbeiten',
		discardTitle: 'Eingaben verwerfen?',
		discardBody:
			'Ungespeicherte Änderungen an diesen Fixkosten gehen beim Schließen verloren. Es wird nichts gespeichert.',
		keepEditing: 'Weiterbearbeiten',
		discard: 'Verwerfen',
	},
	form: {
		description: 'Beschreibung',
		descriptionPlaceholder: {
			groceries: 'z. B. Gemüsekiste',
			household: 'z. B. Putzhilfe',
			housing: 'z. B. Miete',
			leisure: 'z. B. Netflix',
			transport: 'z. B. Carsharing',
			other: 'z. B. Versicherung',
		},
		amount: 'Betrag je Buchung',
		paidBy: 'Bezahlt von',
		you: 'Du',
		interval: 'Rhythmus',
		every: '{months, plural, =1 {Jeden Monat} =12 {Jedes Jahr} other {Alle # Monate}}',
		firstDue: 'Erste Fälligkeit',
		dueEmpty: 'Tag wählen',
		nextDue: 'Nächste Fälligkeit',
		missedBookings:
			'Der Tag ist schon vorbei. {count, plural, one {# Buchung wird} other {# Buchungen werden}} nachgetragen, die WG bekommt eine Nachricht.',
		create: 'Fixkosten anlegen',
		save: 'Speichern',
		error: {
			description: 'Gib eine kurze Beschreibung ein.',
			dueMissing: 'Fälligkeit fehlt.',
			dueOutOfRange: 'Wähle ein Datum höchstens ein Jahr zurück und höchstens zehn Jahre voraus.',
			amountPositive: 'Gib einen Betrag über 0\u00a0€ ein, z.\u00a0B. 12,50.',
			amountDecimals: 'Maximal zwei Nachkommastellen.',
			amountMax: 'Der Betrag darf höchstens 1.000.000\u00a0€ betragen.',
			noMembers: 'Keine Mitglieder vorhanden.',
			invalidShare:
				'Mindestens ein Anteil ist ungültig. Gib einen gültigen Betrag ein oder lasse das Feld leer.',
			invalidWeight: 'Gib für mindestens eine Person eine ganze Zahl von 1 bis 9 ein.',
			splitsEmpty: 'Die Aufteilung ist leer. Gib mindestens einen Betrag ein.',
		},
	},
	split: {
		legend: 'Aufteilung',
		open: 'Aufteilung ändern',
		equalSummary:
			'{count, plural, =1 {Eine Person} =2 {Zu zweit} =3 {Zu dritt} =4 {Zu viert} =5 {Zu fünft} =6 {Zu sechst} other {# Personen}}',
		modeLabel: 'Fixkosten-Aufteilung',
		equal: 'Gleichmäßig',
		manual: 'Manuell',
		shares: 'Anteile',
		weightHint: 'Gib jeder Person ein Gewicht von 1 bis 9. Leer lassen für keinen Anteil.',
		sharePlaceholder: '0,00',
		sumHintNoTotal: 'Die Anteile müssen zusammen den Gesamtbetrag ergeben.',
		sumHint:
			'Verteilt {sum} von {total}, {state, select, match {passt} short {noch {amount} offen} other {{amount} zu viel}}',
	},
	errors: {
		saveCreated: 'Fixkosten konnten nicht angelegt werden',
		saveUpdated: 'Fixkosten konnten nicht aktualisiert werden',
		action: 'Die Änderung konnte nicht gespeichert werden',
		delete: 'Fixkosten konnten nicht gelöscht werden',
		actionFallback: '{subject}. Versuche es gleich erneut.',
		notOwner: 'Nur wer die Fixkosten angelegt hat oder Admin der WG ist, darf das.',
		gone: 'Diese Fixkosten existieren nicht mehr. Lade die Liste neu.',
		euroOnly: 'Fixkosten werden derzeit nur in Euro unterstützt.',
		invalidRequest: 'Die Anfrage war ungültig.',
		memberNotInWg: 'Mindestens ein Mitglied ist nicht mehr in dieser WG.',
		paidByMustIncludeCaller:
			'Um Betrag, Zahler oder Anteile zu ändern, musst du selbst zahlen oder einen Anteil über 0 € haben.',
		changedSave:
			'Diese Fixkosten wurden inzwischen gebucht oder geändert. Die Liste ist neu geladen, bearbeite sie noch einmal.',
		changedAction:
			'Die Fixkosten wurden gerade gebucht oder geändert. Die Liste ist neu geladen, versuche es noch einmal.',
		amountInvalid: 'Prüfe den Betrag.',
		descriptionInvalid: 'Gib eine Beschreibung ein.',
		intervalInvalid: 'Wähle ein gültiges Intervall.',
		dueDateInvalid: 'Prüfe das nächste Fälligkeitsdatum.',
		splitsMismatch:
			'Die Beträge stimmen nicht überein. Die Summe muss genau dem Gesamtbetrag entsprechen.',
		idInvalid: 'Der Eintrag konnte nicht eindeutig zugeordnet werden.',
		deleteFailed: 'Lade die Liste neu und prüfe, ob der Eintrag noch existiert.',
	},
} as const;
