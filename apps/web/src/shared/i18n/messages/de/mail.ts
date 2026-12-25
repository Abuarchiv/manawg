export default {
	shell: {
		linkFallback: 'Falls der Button nicht geht: {url}',
		legalNotice: 'Impressum',
		privacy: 'Datenschutz',
		changeSettings: 'Einstellungen ändern',
		unsubscribe: 'Abbestellen',
	},
	welcome: {
		subject: 'Willkommen bei ManaWG',
		preheader: 'Drei Schritte, dann läuft eure WG.',
		title: 'Dein Konto ist bereit.',
		intro:
			'{named, select, yes {Hallo {firstName}. } other {}}ManaWG hält Ausgaben, Putzplan, Einkauf und Termine für alle in der WG an einem Ort.',
		stepCreate: 'WG anlegen oder per Einladung beitreten',
		stepInvite: 'Mitbewohner einladen',
		stepFirstExpense: 'Erste Ausgabe eintragen',
		button: 'WG einrichten',
		footer: 'Du erhältst diese E-Mail, weil du ein Konto bei ManaWG erstellt hast.',
	},
	invitation: {
		subject: '{inviter} lädt dich in die WG {wgName} ein',
		title: '{inviter} lädt dich in die WG {wgName} ein.',
		eyebrow: 'Einladung',
		preheader:
			'{count, plural, one {Eine Person ist schon dabei.} other {# Leute sind schon dabei.}}',
		captionOne: '{name} ist schon dabei.',
		captionMany: '{names} sind schon dabei.',
		captionMore:
			'{count, plural, one {{names} und eine weitere Person sind schon dabei.} other {{names} und # weitere sind schon dabei.}}',
		button: 'Einladung annehmen',
		footer:
			'Der Link gilt {days} Tage. {inviter} hat deine Adresse eingegeben, wir speichern sie nicht weiter.',
	},
	reminder: {
		subject: 'Noch offen bei {creditor}: {amount}',
		title: 'Noch offen bei {creditor}.',
		amountLabel: 'Offener Betrag',
		age: '{days, plural, =0 {Offen seit heute.} one {Offen seit einem Tag.} other {Offen seit # Tagen.}}',
		netted:
			'Die neuesten Posten. Zahlungen und Ausgaben in die andere Richtung sind im Betrag oben schon verrechnet.',
		oneClick:
			'Sobald du bezahlt hast, trag die Zahlung in der App ein. {creditor} sieht sie dort sofort.',
		button: 'Ausgaben öffnen',
		footer:
			'Erinnerungen kommen höchstens alle zwei Tage von derselben Person und nur, wenn du sie eingeschaltet hast.',
	},
	secondMember: {
		subject: '{name} wohnt jetzt mit in {wgName}',
		preheader: 'Ab jetzt seid ihr zu zweit.',
		title: '{name} wohnt jetzt mit in {wgName}.',
		body: 'Ab jetzt könnt ihr Ausgaben, Putzplan und Einkauf gemeinsam führen.',
		button: 'WG öffnen',
		footer: 'Diese E-Mail kommt nur einmal, wenn in deiner WG die zweite Person dazukommt.',
	},
	soloInvite: {
		subject: 'Noch allein in {wgName}',
		preheader: 'Ein Link reicht, dann sind deine Mitbewohner dabei.',
		eyebrow: 'Einladen',
		title: 'Du bist noch allein in {wgName}.',
		body: 'Teile den Einladungslink aus der App per WhatsApp, Signal oder E-Mail, dann tragen alle ihre Ausgaben selbst ein.',
		button: 'Mitbewohner einladen',
		footer: 'Diese E-Mail kommt nur einmal, einen Tag nachdem du die WG angelegt hast.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} wartet noch auf deine Mitbewohner',
		preheader: 'Ein Tipp öffnet WhatsApp mit fertiger Einladung.',
		title: 'Du bist immer noch allein in {wgName}.',
		body: 'ManaWG funktioniert nur mit deinen Mitbewohnern: Ausgaben und Putzplan brauchen mindestens zwei. Der Button öffnet WhatsApp mit einer fertigen Nachricht samt Einladungslink.',
		link: 'Lieber Signal oder E-Mail? Schick diesen Link: {url}',
		button: 'Per WhatsApp einladen',
		openFlat: 'WG öffnen',
		footer: 'Das ist die zweite und letzte Erinnerung zu dieser WG.',
	},
	accountDeleted: {
		subject: 'Dein Konto ist gelöscht',
		preheader: 'Dein Login ist entfernt.',
		title: 'Dein Konto ist gelöscht.',
		removed:
			'Dein Login sowie deine Push- und Kalender-Abos sind entfernt. Dein Name bleibt in den bisherigen Einträgen eurer WG stehen, damit die Beträge für die anderen stimmen.',
		thanks: 'Danke für die gemeinsame Zeit. Du kannst jederzeit ein neues Konto erstellen.',
		footer: 'Das ist die letzte E-Mail, die du von uns bekommst.',
	},
	moveOut: {
		subject: 'Dein Auszug aus {wgName}',
		preheaderOpen: 'Deine offenen Salden zum Auszug.',
		preheaderSettled: 'Alles beglichen.',
		title: 'Du bist aus {wgName} ausgezogen.',
		intro:
			'Hier ist deine letzte Übersicht aus {wgName}. Deine Einträge bleiben für die anderen erhalten, damit die Beträge stimmen.',
		settled: 'Du hast keine offenen Salden. Alles ist beglichen.',
		row: '{direction, select, owes {An {name}} other {Von {name}}}',
		settleUp:
			'Klärt den Ausgleich direkt mit euren Mitbewohnern. Ein Admin der WG kann deinen Zugang bei Bedarf wieder aktivieren.',
		footer: 'Diese E-Mail kommt nur einmal, wenn du aus einer WG ausziehst.',
	},
	statement: {
		subject: '{month} ist abgerechnet',
		title: '{month} ist abgerechnet.',
		preheader:
			'{people, plural, one {# Person} other {# Personen}}, {expenses, plural, one {# Ausgabe} other {# Ausgaben}}, {status, select, settled {alles ausgeglichen} owed {du bekommst {amount}} multiple {offene Beträge in mehreren Währungen} other {du schuldest {amount}}}.',
		segmentSettled: 'Alles ausgeglichen',
		segmentOwed: 'Du bekommst',
		segmentOwes: 'Du schuldest',
		openAsOf: 'Offen, Stand {date}',
		total: 'Gesamt',
		expenses: 'Ausgaben',
		share: 'Dein Anteil',
		transferFrom: 'von {name}',
		transferTo: 'an {name}',
		viewStatement: 'Abrechnung ansehen',
		attached: 'Die Abrechnung als PDF hängt an.',
		cadence: 'Einmal im Monat, am Ersten.',
	},
} as const;
