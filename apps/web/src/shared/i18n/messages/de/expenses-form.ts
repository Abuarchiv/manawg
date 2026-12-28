export default {
	title: {
		editTemplate: 'Fixkosten bearbeiten',
		editQueuedTemplate: 'Wartende Fixkosten bearbeiten',
		editQueuedExpense: 'Wartende Ausgabe bearbeiten',
		edit: 'Ausgabe bearbeiten',
		add: 'Neue Ausgabe',
	},
	submit: {
		saveTemplate: 'Fixkosten speichern',
		saveTemplateAria: 'Fixkosten speichern',
		saveAsExpense: 'Als Ausgabe speichern',
		save: 'Ausgabe speichern',
		saveAria: 'Ausgabe speichern',
	},
	fields: {
		description: 'Beschreibung',
		descriptionPlaceholder: 'z. B. Einkauf',
		amount: 'Betrag',
		category: 'Kategorie',
		date: 'Datum',
		paidBy: 'Bezahlt von',
		yourShare: 'Dein Anteil',
		dateMissing: 'Datum wählen',
		you: 'Du',
		payerYou: '{name} (du)',
		payerLocked: 'Lässt sich nachträglich nicht ändern.',
	},
	actions: {
		loadServer: 'Server-Version laden',
		keepDraft: 'Meinen Entwurf behalten',
	},
	draft: {
		replaceTitle: 'Entwurf verwerfen?',
		replaceBody:
			'Deine ungespeicherten Eingaben werden durch „{description}“ ersetzt. Bereits gespeicherte Ausgaben bleiben erhalten.',
		replaceKeep: 'Entwurf behalten',
		replaceDiscard: 'Entwurf verwerfen',
		closeTitle: 'Eingaben behalten?',
		closeBody: 'Du kannst später weitermachen.',
		closeContinue: 'Zurück zur Ausgabe',
		closeDiscard: 'Verwerfen',
		closeKeep: 'Für später behalten',
		existingKept: 'Dein vorhandener Entwurf bleibt erhalten.',
		replaceWith: 'Entwurf verwerfen und „{description}“ übernehmen',
		kept: 'Entwurf, noch nicht gespeichert',
		clear: 'Leeren',
		notSynced: 'Noch nicht synchronisiert. Die Änderung wird gesendet, sobald du online bist.',
	},
	split: {
		alone: 'Du bist noch allein. Die Ausgabe zählt nur für dich, du kannst sie später ändern.',
		toggleAria: 'Aufteilung',
		equal: 'Gleichmäßig',
		equalAria: 'Aufteilung: Gleichmäßig',
		manual: 'Manuell',
		manualAria: 'Aufteilung: Manuell',
		shares: 'Anteile',
		sharesAria: 'Aufteilung: Nach Anteilen',
		weightAria: '{self, select, yes {Du, dein Gewicht} other {Gewicht {name}}}, 1 bis 9',
		weightHint: 'Gib jeder Person ein Gewicht von 1 bis 9. Leer lassen für keinen Anteil.',
		lockedHint: 'Anteile ausgezogener Personen bleiben gleich. Den Rest teilen sich die anderen.',
		movedOut: '(ausgezogen)',
		shareAria:
			'{self, select, yes {Du, dein Anteil} other {Anteil {name}}} in {currency, select, EUR {Euro} other {{currency}}}',
		shareAriaMovedOut:
			'Anteil {name} in {currency, select, EUR {Euro} other {{currency}}}, ausgezogen. Anteil bleibt unverändert.',
		zeroHint: 'Leer lassen oder {zero} für keinen Anteil.',
		settledShareLocked:
			'Der Anteil von {name} ist mit {previous} schon bezahlt{removed, select, yes {} other {, neu wären es {next}}}. Nimm in der Ausgabe erst den Haken bei {name} weg.',
		participantsAria: 'Beteiligte Personen',
		distribute: 'Rest aufteilen',
	},
	extras: {
		addReceipt: 'Hinzufügen',
		attached: 'Angehängt',
		receipt: 'Beleg',
		repeat: 'Wiederholen',
		never: 'Nie',
		repeatHint: 'Trägt sich am {date} von selbst wieder ein und steht dann unter Fixkosten.',
		readReceipt: 'Betrag vom Beleg lesen',
		readingReceipt: 'Beleg wird gelesen …',
		receiptFound: 'Erkannt: {details}',
		receiptApply: 'Übernehmen',
		receiptNothing: 'Auf dem Beleg keinen Betrag gefunden.',
		receiptMatches: 'Der Betrag passt schon.',
	},
	duplicate: {
		hint: 'Schon eingetragen? {day} von {name} bezahlt: „{title}“',
	},
	/** Why the expense cannot be saved, above the save button. */
	blocked: {
		settledShare: 'Der Anteil von {name} ist schon bezahlt.',
		amount: 'Der Betrag stimmt noch nicht.',
		open: 'Noch {amount} offen',
		tooMuch: '{amount} zu viel',
		ownShare: 'Ohne deinen Anteil kann nur {payer} das eintragen.',
		uploading: 'Der Beleg lädt noch.',
	},
	intervals: {
		monthly: 'monatlich',
		quarterly: 'quartalsweise',
		halfYearly: 'halbjährlich',
		yearly: 'jährlich',
		everyMonths: 'alle {count} Monate',
	},
	validation: {
		description: 'Gib eine kurze Beschreibung ein.',
		date: 'Wähle ein Datum, das nicht in der Zukunft liegt.',
		amountDecimals:
			'{digits, plural, =0 {Gib den Betrag ohne Nachkommastellen ein.} one {Höchstens # Nachkommastelle.} other {Höchstens # Nachkommastellen.}}',
		amountTooLarge: 'Der Betrag darf höchstens {max} betragen.',
		amountInvalid: 'Gib einen Betrag über {zero} ein, z.\u00a0B. {example}.',
	},
	notices: {
		receiptUploadFailed:
			'Beleg konnte nicht hochgeladen werden. Versuche es erneut oder entferne ihn.',
		draftBroken:
			'Die Zuordnung dieses Entwurfs ist beschädigt. Öffne die ursprüngliche Ausgabe erneut oder verwirf den Entwurf.',
		draftBrokenKept:
			'Die Zuordnung dieses Entwurfs ist beschädigt. Deine Eingaben bleiben erhalten; öffne die ursprüngliche Ausgabe erneut oder verwirf den Entwurf.',
		reloadFailed: 'Die Liste konnte nicht neu geladen werden. Versuche es gleich noch einmal.',
		conflict:
			'Diese Ausgabe wurde inzwischen geändert. Lade die Liste neu und entscheide dann, welche Version stimmt.',
		templateUnavailable:
			'Diese Fixkosten sind gerade nicht verfügbar. Aktualisiere die Seite und versuche es erneut.',
		saved: 'Ausgabe gespeichert.',
		updated: 'Ausgabe aktualisiert.',
		savedLent:
			'{count, plural, one {Gespeichert. Du hast {amount} für {name} ausgelegt.} other {Gespeichert. Du hast {amount} für {count} Personen ausgelegt.}}',
		savedOwe: 'Gespeichert. Dein Anteil: {amount}.',
		savedOwn: 'Gespeichert. Nur für dich, nichts zu verrechnen.',
		noMoneyMoved: 'Bezahlt wird außerhalb der App.',
		repeatSaved: 'Steht jetzt auch unter Fixkosten.',
		repeatFailed:
			'Die Ausgabe ist gespeichert, aber nicht unter Fixkosten. Trag sie dort noch einmal ein.',
		keyUnavailableExpense: 'Ausgabe konnte nicht sicher gesendet werden. Versuche es erneut.',
		keyUnavailableRecurring:
			'Fixkosten-Ausgabe konnte nicht sicher gesendet werden. Versuche es erneut.',
		keyUnavailableTemplate:
			'Fixkosten konnten nicht sicher gespeichert werden. Versuche es erneut.',
		recurringQueued:
			'Ausgabe offline vorgemerkt. Die Fixkosten ändern sich erst, wenn du wieder online bist.',
		recurringQueueBlocked:
			'Offline-Speicher ist blockiert. Die Fixkosten-Ausgabe konnte nicht vorgemerkt werden und wurde zurückgesetzt.',
		recurringBooked: 'Fixkosten-Ausgabe wurde erstellt.',
		templateSavedOffline: 'Die Fixkosten warten auf Verbindung.',
		templateGoneRemoved: 'Diese Fixkosten gibt es nicht mehr.',
		templateUpdated: 'Fixkosten aktualisiert.',
		templateSaved: 'Fixkosten gespeichert.',
		queueBlockedDraft:
			'Offline-Speicher ist blockiert. Lass den Entwurf offen und versuche es später erneut.',
		offlineDraftCleanupFailed:
			'Offline gespeichert, aber der alte Entwurf konnte nicht entfernt werden. Prüfe die Offline-Warteschlange.',
		draftCleanupFailed: 'Gespeichert, aber der alte Offline-Entwurf konnte nicht entfernt werden.',
		queueEditAlreadySent: 'Der Eintrag wurde inzwischen schon gesendet. Bitte prüfe die Liste.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'Die Anfrage war ungültig.',
		splitSumMismatch:
			'Die Beträge stimmen nicht überein. Die Summe muss genau dem Gesamtbetrag entsprechen.',
		paidByMustIncludeCaller:
			'Wenn du für jemand anderen buchst, muss dein eigener Anteil größer als 0 sein.',
		notTemplateOwner:
			'Nur wer die Fixkosten angelegt hat oder Admin der WG ist, kann sie ändern oder löschen.',
		recurringNotFound: 'Diese Fixkosten gibt es nicht mehr. Lade die Ausgaben neu.',
		editedExpenseDeleted:
			'Die ursprüngliche Ausgabe wurde gelöscht. Deine ungespeicherten Änderungen bleiben im Entwurf; du kannst sie kopieren oder den Entwurf verwerfen.',
		save: {
			subject: 'Ausgabe konnte nicht gespeichert werden',
			amountInvalid: 'Der Betrag ist ungültig.',
			descriptionInvalid: 'Die Beschreibung muss 1 bis {max} Zeichen haben.',
			currencyInvalid: 'Die Währung ist ungültig.',
			imageInvalid: 'Der Anhang ist ungültig.',
			imageRemoved: 'Der Anhang wurde entfernt. Lade ihn erneut hoch.',
			expectedUpdatedAtInvalid: 'Lade die Liste neu und versuche es erneut.',
			occurredAtInvalid: 'Prüfe das Ausgabedatum.',
			splitsDuplicateDebtor:
				'Die Aufteilung enthält eine Person doppelt. Jede Person darf nur einmal vorkommen.',
			notPayer: 'Nur wer bezahlt hat, kann diese Ausgabe bearbeiten.',
			hasSettledShares:
				'Ein Anteil ist schon bezahlt. Betrag und Aufteilung bleiben deshalb, wie sie sind; Beschreibung, Datum und Kategorie lassen sich ändern.',
			recurringPaused: 'Diese Fixkosten sind pausiert. Setze sie in den Fixkosten fort.',
			recurringAdvanced:
				'Diese Fixkosten wurden für diese Fälligkeit schon übernommen. Lade die Ausgaben neu und prüfe die Liste.',
			recurringChanged:
				'Diese Fixkosten wurden inzwischen geändert. Die Liste ist neu geladen: Prüfe Betrag und Aufteilung und trage sie dann erneut ein.',
			memberNotInWg: 'Mindestens ein Mitglied ist nicht mehr in dieser WG.',
			insertFailed: 'Prüfe die Ausgabenliste und versuche es erneut.',
			splitInsertFailed:
				'Ausgabe konnte nicht vollständig gespeichert werden: Lade die Ausgaben neu und prüfe die Aufteilung.',
			fetchFailed:
				'Ausgabe wurde möglicherweise gespeichert: Lade die Ausgaben neu und prüfe den Eintrag.',
		},
		template: {
			subject: 'Fixkosten konnten nicht gespeichert werden',
			memberNotInWg: 'Mindestens ein Mitglied dieser Fixkosten ist nicht mehr in dieser WG.',
			insertFailed: 'Prüfe die Liste und versuche es erneut.',
			updateFailed:
				'Fixkosten konnten nicht aktualisiert werden: Lade die Ausgaben neu und prüfe sie.',
			amountInvalid: 'Prüfe den Betrag.',
			descriptionInvalid: 'Gib eine Beschreibung ein.',
			intervalInvalid: 'Wähle ein gültiges Intervall.',
			dueDateInvalid: 'Prüfe das nächste Fälligkeitsdatum.',
			changed:
				'Diese Fixkosten wurden gerade eingetragen oder geändert. Lade die Ausgaben neu und bearbeite sie erneut.',
		},
		templateDelete: {
			subject: 'Fixkosten konnten nicht gelöscht werden',
			idInvalid: 'Diese Fixkosten konnten nicht eindeutig zugeordnet werden.',
			deleteFailed: 'Lade die Ausgaben neu und prüfe, ob es sie noch gibt.',
		},
		advance: {
			alreadyAdvanced:
				'Ausgabe wurde erstellt, aber die Fixkosten waren schon weitergeschoben. Prüfe kurz, ob sie doppelt übernommen wurden.',
			updateFailed:
				'Ausgabe wurde erstellt, aber die Fixkosten konnten nicht weitergeschoben werden. Lade die Ausgaben neu und prüfe die nächste Fälligkeit.',
			generic:
				'Ausgabe wurde erstellt, aber die Fixkosten konnten nicht weitergeschoben werden. Prüfe sie später noch einmal.',
		},
		split: {
			invalidShare:
				'Mindestens ein Anteil ist ungültig. Gib einen gültigen Betrag ein oder lasse das Feld leer.',
			invalidWeight: 'Gib für mindestens eine Person eine ganze Zahl von 1 bis 9 ein.',
			empty: 'Gib mindestens einen Betrag ein.',
			noMembers: 'Wähle mindestens eine beteiligte Person aus.',
		},
	},
} as const;
