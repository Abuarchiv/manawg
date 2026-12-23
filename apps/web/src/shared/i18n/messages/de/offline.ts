import failure from './offline-failure';

export default {
	failure,
	state: {
		reviewRequired:
			'Der Eintrag ist vielleicht schon gespeichert, deine letzte Änderung aber nicht.',
		replayExpired: 'Der Eintrag ist vielleicht schon gespeichert, sieh in der WG nach.',
		invalidActionTime: 'Der Eintrag ist vielleicht schon gespeichert, sieh in der WG nach.',
		serverCheck: '{detail}',
		imageMissing: 'Das Foto ist nicht mehr auf diesem Gerät.',
		imageRemoved: 'Das Foto dazu gibt es nicht mehr.',
		recurringAdvance: 'Die Ausgabe ist gespeichert, der nächste Termin der Fixkosten noch nicht.',
		reauth: 'Melde dich an, dann wird es gesendet.',
		idempotency: 'Das hat noch nicht geklappt, später wird es noch mal versucht.',
	},
	copy: {
		queueCount:
			'{count, plural, =0 {Alles gesendet.} one {# Änderung wartet.} other {# Änderungen warten.}}',
		synced: '{count, plural, one {# Änderung gesendet.} other {# Änderungen gesendet.}}',
		remaining: '{count, plural, one {# Änderung wartet noch.} other {# Änderungen warten noch.}}',
		syncedAndRemaining: '{synced} {remaining}',
		syncedOffline: '{count, plural, one {# Änderung gesendet.} other {# Änderungen gesendet.}}',
		replayUnsupported:
			'Dieser Browser kann von hier nichts nachsenden. Öffne ManaWG über https in einem aktuellen Browser.',
		nothingLeft: 'Alles gesendet.',
		nothingSynced: 'Noch nichts gesendet, alles bleibt gespeichert.',
		syncNotStarted: 'Hat nicht geklappt, alles bleibt gespeichert.',
	},
	summary: {
		verbatim: '{text}',
		shopping: { title: 'Einkaufsliste', fallback: 'Neuer Artikel', itemFallback: 'Artikel' },
		shoppingUpdate: '{bought, select, yes {{name} abhaken} other {{name} wieder auf die Liste}}',
		announcement: { title: 'Pinnwand', fallback: 'Neuer Beitrag' },
		absence: { title: 'Putzplan', detail: 'Abwesenheit' },
		chore: { title: 'Putzplan', fallback: 'Neue Aufgabe' },
		choreComplete: { title: 'Putzplan', detail: 'Aufgabe abhaken' },
		expense: { title: 'Ausgaben', fallback: 'Neue Ausgabe' },
		expenseUpdate: { title: 'Geänderte Ausgabe', fallback: 'Ausgabe' },
		recurring: { title: 'Fixkosten', fallback: 'Neue Fixkosten' },
		recurringAdvance: { title: 'Fixkosten', detail: 'Nächster Termin' },
	},
	risk: {
		stale: {
			title: 'Vor dem Senden prüfen',
			detail: 'Prüfe den Eintrag, bevor du ihn erneut sendest.',
		},
		shoppingUpdate: {
			title: 'Status prüfen',
			detail: 'Prüfe kurz, ob der Einkauf inzwischen von jemand anderem geändert wurde.',
		},
		announcement: {
			title: 'Pinnwand prüfen',
			detail: 'Prüfe kurz, ob Inhalt, Kategorie oder Status inzwischen überholt sind.',
		},
		absence: {
			title: 'Abwesenheit prüfen',
			detail: 'Prüfe kurz, ob Zeitraum oder Putzplan inzwischen geändert wurden.',
		},
		chore: {
			title: 'Putzplan prüfen',
			detail: 'Prüfe kurz, ob Aufgabe, Intervall oder Zuweisung inzwischen geändert wurden.',
		},
		choreComplete: {
			title: 'Möglicher Konflikt',
			detail: 'Prüfe kurz, ob die Aufgabe inzwischen schon erledigt oder neu zugewiesen wurde.',
		},
		expense: {
			title: 'Aufteilung prüfen',
			detail:
				'Wenn sich Mitglieder oder Beträge geändert haben, bearbeite die Ausgabe vor dem Senden.',
		},
		expenseUpdate: {
			title: 'Version prüfen',
			detail: 'Die Ausgabe wird nur aktualisiert, wenn sie seit dem Bearbeiten unverändert blieb.',
		},
		recurring: {
			title: 'Fixkosten prüfen',
			detail: 'Prüfe Fälligkeit und Aufteilung, bevor die Vorlage gesendet wird.',
		},
		recurringAdvance: {
			title: 'Fixkosten prüfen',
			detail: 'Prüfe kurz, ob die Vorlage inzwischen schon weitergeschoben wurde.',
		},
		timeUnclear: {
			title: 'Zeitpunkt prüfen',
			detail: 'Der gespeicherte Zeitpunkt ist unklar. Prüfe den Eintrag vor dem erneuten Senden.',
		},
		timeFuture: {
			title: 'Zeitpunkt prüfen',
			detail: 'Der gespeicherte Zeitpunkt liegt in der Zukunft. Prüfe den Eintrag vor dem Senden.',
		},
	},
	conflict: {
		unknownDate: 'Datum unbekannt',
		templateExists:
			'Gleiche Fixkosten-Vorlage existiert schon. Nächste Fälligkeit dort: {date}. Prüfe vor dem Senden, ob es ein Duplikat wäre.',
		advanceSame:
			'Server-Vorlage ist noch auf der erwarteten Fälligkeit {expected}. Du kannst die Offline-Aktion senden.',
		advanceMoved:
			'Server-Vorlage steht inzwischen auf {server} statt {expected}. Prüfe vor dem Senden, ob die Fälligkeit schon nachgeholt wurde.',
	},
	queue: {
		title: 'Nicht gesendet',
		waiting: 'Wird gesendet, sobald du wieder Internet hast.',
		meta: '{place}, {time}',
		send: 'Jetzt senden',
		edit: 'Bearbeiten',
		editLabel: '{name}: bearbeiten',
		look: 'Nachsehen',
		lookLabel: '{name}: in der WG nachsehen',
		withoutPhoto: 'Ohne Foto senden',
		withoutPhotoLabel: '{name}: ohne Foto senden',
		discard: 'Verwerfen',
		discardLabel: '{name}: verwerfen',
		discardTitle: 'Eintrag verwerfen?',
		discardBody: '„{name}“ wurde nicht gesendet und ist danach weg.',
		keep: 'Behalten',
		draftExists: 'Im Formular steht noch etwas Angefangenes. Speichere oder verwirf es zuerst.',
		storageBlocked: 'Dein Browser lässt gerade kein Speichern zu.',
	},
} as const;
