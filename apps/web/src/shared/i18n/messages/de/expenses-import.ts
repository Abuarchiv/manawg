export default {
	title: 'Ausgaben importieren',
	shortTitle: 'Import',
	back: 'Zurück zu Ausgaben',
	stepOf: 'Schritt {step} von 5',
	progressAria: 'Import: Schritt {step} von 5',
	boundary: {
		title: 'Import-Assistent konnte nicht geladen werden',
		body: 'Beim Laden des Import-Assistenten ist ein Fehler aufgetreten. Bitte versuche es erneut oder kehre zur WG-Übersicht zurück.',
	},
	actions: {
		back: 'Zurück',
		next: 'Weiter',
		import:
			'{count, plural, one {{count, number, ::group-off} Ausgabe} other {{count, number, ::group-off} Ausgaben}} importieren',
		importing: 'Import läuft…',
		toExpenses: 'Zu den Ausgaben',
		again: 'Neu importieren',
	},
	source: {
		heading: 'Woher kommen die Ausgaben?',
		hint: 'Exportiere eure Gruppe dort als Datei. Die Datei wählst du im nächsten Schritt aus.',
		splitwise: { title: 'Splitwise', hint: 'CSV-Datei' },
		splid: { title: 'Splid', hint: 'CSV-Datei' },
		tricount: { title: 'Tricount', hint: 'Tabelle als CSV speichern' },
		settleup: { title: 'Settle Up', hint: 'CSV-Datei' },
		screenshot: { title: 'Screenshot', hint: 'Foto oder Bildschirmfoto' },
	},
	input: {
		headingImage: 'Welches Bild?',
		headingFile: 'Datei aus {source}',
		screenshot: {
			ariaLabel: 'Screenshot auswählen',
			fallback: 'Bild auswählen',
			hint: 'Foto oder Bildschirmfoto bis 10 MB, nur Beträge in Euro',
			change: 'Anderes Bild auswählen',
			running: 'Bild wird ausgewertet. Das kann 30 Sekunden dauern.',
			summary: 'Ergebnis prüfen oder korrigieren',
			label: 'Erkannte Daten',
			placeholder: 'Ergebnis hier prüfen und korrigieren',
		},
		csv: {
			ariaLabel: 'CSV-Datei auswählen',
			fallback: 'Datei auswählen',
			hint: 'Export-Datei bis 5 MB',
			change: 'Andere Datei auswählen',
			summary: 'Oder Inhalt einfügen',
			label: 'Inhalt des Exports',
			placeholder: 'Füge den Inhalt deines Exports hier ein',
		},
		errors: {
			imageTooLarge: 'Das Bild ist zu groß (max. 10 MB).',
			csvTooLarge: 'Die CSV-Datei ist zu groß (max. 5 MB).',
			fileUnreadable: 'Die Datei konnte nicht gelesen werden. Wähle sie erneut aus.',
			ocrNeedsReload:
				'Texterkennung konnte nicht geladen werden. Prüfe die Internetverbindung und lade die Seite neu, bevor du es erneut versuchst.',
			ocrInit:
				'Texterkennung konnte nicht initialisiert werden. Prüfe die Internetverbindung und versuche es erneut.',
			ocrFailed: 'Texterkennung fehlgeschlagen. Versuche es mit einem klareren Bild.',
		},
	},
	mapping: {
		heading: 'Wer ist wer?',
		open: 'Ordne die Namen zu, die noch offen sind.',
		fuzzy: 'Einige Namen wurden nur nach Ähnlichkeit zugeordnet. Bitte prüfen.',
		allRecognised: 'Alle Namen automatisch erkannt. Bitte prüfen.',
		noNames: 'Keine Namen erkannt.',
		suggestion: 'Vorschlag, bitte prüfen',
		selectAria: 'Mitglied für {name} wählen',
		unassigned: 'Zuordnen',
		skip: 'Nicht übernehmen',
		skipHint: 'Ausgaben mit {name} werden nicht importiert, z. B. weil die Person ausgezogen ist.',
		required: 'Bitte WG-Mitglied auswählen.',
		shared: '{member} ist schon {other} zugeordnet. Beide Anteile gehen an {member}.',
	},
	preview: {
		heading: 'Stimmt alles?',
		selected: '{count} von {total} Ausgaben',
		hint: 'Prüfe Beträge und Anteile. Nicht gewünschte Einträge abwählen.',
		skipDuplicates: 'Duplikate überspringen',
		skipDuplicatesHint: 'Gleiches Datum, Beschreibung, Betrag und zahlende Person.',
		listAria: 'Import-Vorschau',
		entryAria: 'Eintrag {number} importieren',
		paidBy: 'bezahlt von {name}',
		splitAria: 'Aufteilung',
		each: 'je {amount}',
		rejectedTitle:
			'{count, plural, one {{count, number, ::group-off} Zeile konnte nicht gelesen werden} other {{count, number, ::group-off} Zeilen konnten nicht gelesen werden}}',
		rejectedDetails: 'Details anzeigen',
		rejectedRow: 'Zeile {line}: {description} ({reason})',
	},
	result: {
		heading:
			'{count, plural, =0 {Nichts importiert} one {{count, number, ::group-off} Ausgabe importiert} other {{count, number, ::group-off} Ausgaben importiert}}',
		skipped:
			'{count, plural, one {{count, number, ::group-off} Eintrag} other {{count, number, ::group-off} Einträge}} übersprungen',
		warningFailed:
			'Der Import wurde gespeichert, aber die WG-Benachrichtigung konnte nicht an alle zugestellt werden.',
		warningUnknown:
			'Der Import wurde gespeichert, aber die Zustellung der WG-Benachrichtigung konnte nicht bestätigt werden.',
		rejectedTitle: 'Nicht übernommene Einträge',
		rejectedEntry: 'Eintrag {number}',
	},
	leave: {
		title: 'Import-Eingaben verwerfen?',
		description:
			'Die bisher eingegebenen Daten und Zuordnungen gehen verloren. Es werden keine neuen Ausgaben importiert.',
		keep: 'Weiterbearbeiten',
		discard: 'Verwerfen',
	},
	history: {
		title: 'Frühere Importe',
		loadFailed: 'Frühere Importe konnten nicht geladen werden.',
		splitwise: 'Splitwise',
		splid: 'Splid',
		tricount: 'Tricount',
		settleup: 'Settle Up',
		screenshot: 'Screenshot',
		other: 'Import',
		description: '{source} vom {date}',
		entry:
			'{count, plural, one {{count, number, ::group-off} Ausgabe} other {{count, number, ::group-off} Ausgaben}}, {date}',
		by: 'von {author}',
	},
	undo: {
		button: 'Import rückgängig machen',
		title: 'Import rückgängig machen?',
		body: 'Alle Ausgaben aus diesem Import werden entfernt.',
		confirm: 'Entfernen',
		actionsAria: 'Weitere Aktionen: Import {description}',
		cancel: 'Abbrechen',
		doneTitle: 'Import rückgängig gemacht',
		removed:
			'{count, plural, one {{count, number, ::group-off} Ausgabe wurde} other {{count, number, ::group-off} Ausgaben wurden}} entfernt',
		doneUnknown: 'Import rückgängig gemacht.',
		done: 'Import rückgängig gemacht: {count, plural, one {{count, number, ::group-off} Ausgabe} other {{count, number, ::group-off} Ausgaben}} entfernt.',
		errors: {
			settled:
				'Einige Anteile dieses Imports sind schon bezahlt. Entferne die Ausgaben einzeln, wenn sie falsch sind.',
			notOwner: 'Nur wer importiert hat oder ein Admin kann diesen Import rückgängig machen.',
			notFound: 'Dieser Import ist nicht mehr vorhanden.',
			fallback: 'Der Import konnte nicht rückgängig gemacht werden.',
		},
	},
	errors: {
		failedPreview: 'Vorschau fehlgeschlagen',
		failedImport: 'Import fehlgeschlagen',
		keyUnavailable: 'Der Import konnte nicht sicher gesendet werden. Versuche es erneut.',
		rateLimited: 'Zu viele Importversuche. Warte kurz und versuche es erneut.',
		retryLater: 'Der Import konnte gerade nicht verarbeitet werden. Versuche es gleich erneut.',
		sessionExpired: 'Öffne die WG erneut, damit deine Mitgliedschaft geladen wird.',
		wgUnavailable: 'Die WG wurde nicht gefunden. Öffne den aktuellen WG-Link erneut.',
		invalidShareCode: 'Der WG-Link ist ungültig. Öffne die WG erneut.',
		authInvalidated: 'Deine WG-Zuordnung fehlt. Tritt der WG erneut bei.',
		memberDeactivated: 'Deine Mitgliedschaft ist nicht mehr aktiv. Tritt der WG erneut bei.',
		memberNotInWg: 'Mindestens eine Zuordnung gehört nicht mehr zu dieser WG. Prüfe die Zuordnung.',
		mappingIncomplete: 'Bitte ordne alle Namen einem WG-Mitglied zu.',
		payloadChanged: 'Die Eingabe wurde nach der Vorschau geändert. Erstelle die Vorschau neu.',
		payloadTooLarge:
			'Die Datei ist zu groß. Wähle eine kleinere Datei (CSV bis 5 MB, Bild bis 10 MB).',
		tooManyRows:
			'Die Datei hat zu viele Zeilen (max. 2.000). Teile den Export in mehrere Dateien auf.',
		emptyPayload: 'Keine Ausgaben gefunden. Prüfe den Inhalt und versuche es erneut.',
		noneFromSource: 'In dieser Datei sind keine Ausgaben aus {source}.',
		rowsUnreadable:
			'Keine Zeile der Datei konnte gelesen werden. Prüfe Datum, Betrag und zahlende Person in der Datei.',
		invalidSkipIndexes: 'Die Auswahl ist veraltet. Öffne die Vorschau erneut.',
		previewHashRequired: 'Die Vorschau fehlt. Erstelle sie erneut.',
		invalidBody:
			'Die Importdaten konnten nicht gelesen werden. Prüfe den Export und versuche es erneut.',
		payerUnmapped: 'Die zahlende Person konnte nicht zugeordnet werden. Prüfe die Zuordnung.',
		noValidSplits: 'Keine gültige Aufteilung gefunden. Prüfe die Anteile.',
		splitSumMismatch: 'Die Anteile ergeben nicht den Gesamtbetrag. Prüfe die Datei.',
		paidByMustIncludeCaller:
			'Du kannst nur Ausgaben importieren, die du bezahlt hast oder an denen du beteiligt bist. Komplette WG-Historien importiert der Admin.',
		insertFailed: 'Dieser Eintrag konnte nicht gespeichert werden. Versuche es erneut.',
		importInsertFailed:
			'Der Import konnte gerade nicht gespeichert werden. Versuche es gleich erneut.',
		fallback: 'Der Import konnte nicht abgeschlossen werden. Versuche es erneut.',
	},
	recovery: {
		mapping: 'Zuordnung prüfen',
		preview: 'Vorschau öffnen',
		input: 'Eingabe korrigieren',
		retry: 'Erneut versuchen',
	},
	rejected: {
		dateInvalid: 'Datum nicht lesbar',
		amountInvalid: 'Betrag nicht lesbar',
		noParticipants: 'Keine beteiligte Person',
		payerMissing: 'Zahlende Person fehlt',
		multiplePayers: 'Mehrere zahlende Personen, bitte von Hand erfassen',
		incomeUnsupported: 'Einnahme, bitte von Hand erfassen',
		currencyUnsupported: 'Fremdwährung, importiert wird nur EUR',
		fallback: 'Zeile nicht importierbar',
	},
	warnings: {
		quoted: '„{name}“',
		list: '{head}, {tail}',
		unknownColumns:
			'{count, plural, one {Spalte {columns} wurde nicht erkannt und ignoriert.} other {Spalten {columns} wurden nicht erkannt und ignoriert.}}',
		splitsDrift:
			'Die Aufteilung wich minimal vom Gesamtbetrag ab und wurde automatisch angeglichen.',
		splitsDiscarded:
			'Die eigene Aufteilung wich zu stark vom Gesamtbetrag ab und wurde verworfen. Stattdessen wurde gleichmäßig aufgeteilt.',
		paymentRow:
			'Rückzahlung, keine Ausgabe. Überspring die Zeile, wenn sie nicht ins Haushaltsbuch soll.',
		ocr: 'Aus dem Bild erkannt: Prüfe Datum, Betrag und zahlende Person. Die Ausgabe wird nur der zahlenden Person zugeordnet, es entsteht keine Schuld.',
		fallback: 'Bitte prüfe diese Zeile.',
	},
} as const;
