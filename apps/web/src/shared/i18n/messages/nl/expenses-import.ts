import type { Catalog } from '../catalog';
import type de from '../de/expenses-import';

export default {
	title: 'Uitgaven importeren',
	shortTitle: 'Import',
	back: 'Terug naar uitgaven',
	stepOf: 'Stap {step} van 5',
	progressAria: 'Import: stap {step} van 5',
	boundary: {
		title: 'De import laadt nu niet',
	},
	actions: {
		back: 'Terug',
		next: 'Doorgaan',
		import: '{count, plural, one {# uitgave} other {# uitgaven}} importeren',
		importing: 'Importeren…',
		toExpenses: 'Naar de uitgaven',
		again: 'Opnieuw importeren',
	},
	source: {
		heading: 'Waar komen de uitgaven vandaan?',
		hint: 'Exporteer daar jullie groep als bestand. Je kiest het bestand in de volgende stap.',
		splitwise: { title: 'Splitwise', hint: 'CSV-bestand' },
		splid: { title: 'Splid', hint: 'CSV-bestand' },
		tricount: { title: 'Tricount', hint: 'Sla de spreadsheet op als CSV' },
		settleup: { title: 'Settle Up', hint: 'CSV-bestand' },
		screenshot: { title: 'Screenshot', hint: 'Foto of schermafbeelding' },
	},
	input: {
		headingImage: 'Welke afbeelding?',
		headingFile: 'Bestand uit {source}',
		screenshot: {
			ariaLabel: 'Screenshot kiezen',
			fallback: 'Afbeelding kiezen',
			hint: 'Foto of schermafbeelding tot 10 MB, alleen bedragen in euro',
			change: 'Andere afbeelding kiezen',
			running: 'De afbeelding wordt gelezen. Dit kan tot 30 seconden duren.',
			summary: 'Resultaat controleren of verbeteren',
			label: 'Herkende gegevens',
			placeholder: 'Controleer en verbeter het resultaat hier',
		},
		csv: {
			ariaLabel: 'CSV-bestand kiezen',
			fallback: 'Bestand kiezen',
			hint: 'Exportbestand tot 5 MB',
			change: 'Ander bestand kiezen',
			summary: 'Of plak de inhoud',
			label: 'Inhoud van de export',
			placeholder: 'Plak hier de inhoud van je export',
		},
		errors: {
			imageTooLarge: 'De afbeelding is te groot (max. 10 MB).',
			csvTooLarge: 'Het CSV-bestand is te groot (max. 5 MB).',
			fileUnreadable: 'Het bestand kon niet worden gelezen. Kies het opnieuw.',
			ocrNeedsReload:
				'Tekstherkenning kon niet worden geladen. Controleer je internetverbinding en laad de pagina opnieuw voordat je het nog eens probeert.',
			ocrInit:
				'Tekstherkenning kon niet worden gestart. Controleer je internetverbinding en probeer het opnieuw.',
			ocrFailed: 'Tekstherkenning mislukt. Probeer een scherpere afbeelding.',
		},
	},
	mapping: {
		heading: 'Wie is wie?',
		open: 'Koppel de namen die nog openstaan.',
		fuzzy: 'Sommige namen zijn alleen op gelijkenis gekoppeld. Controleer ze.',
		allRecognised: 'Alle namen zijn automatisch herkend. Controleer ze.',
		noNames: 'Geen namen gevonden.',
		suggestion: 'Voorstel, controleer het',
		selectAria: 'Huisgenoot kiezen voor {name}',
		unassigned: 'Koppelen',
		skip: 'Weglaten',
		skipHint:
			'Uitgaven met {name} worden niet geïmporteerd, bijvoorbeeld omdat die persoon is verhuisd.',
		required: 'Kies een huisgenoot.',
		shared: '{other} is al gekoppeld aan {member}. Beide delen gaan naar {member}.',
	},
	preview: {
		heading: 'Klopt alles?',
		selected: '{count} van {total} uitgaven',
		hint: 'Controleer bedragen en delen. Vink regels die je niet wilt uit.',
		skipDuplicates: 'Dubbele overslaan',
		skipDuplicatesHint: 'Zelfde datum, omschrijving, bedrag en betaler.',
		listAria: 'Voorbeeld van de import',
		entryAria: 'Importregel {number}',
		paidBy: 'betaald door {name}',
		splitAria: 'Verdeling',
		each: '{amount} per persoon',
		rejectedTitle:
			'{count, plural, one {# rij kon niet worden gelezen} other {# rijen konden niet worden gelezen}}',
		rejectedDetails: 'Details tonen',
		rejectedRow: 'Rij {line}: {description} ({reason})',
	},
	result: {
		heading:
			'{count, plural, =0 {Niets geïmporteerd} one {# uitgave geïmporteerd} other {# uitgaven geïmporteerd}}',
		skipped: '{count, plural, one {# regel} other {# regels}} overgeslagen',
		warningFailed:
			'De import is opgeslagen, maar de melding aan het huis kon niet bij iedereen worden afgeleverd.',
		warningUnknown:
			'De import is opgeslagen, maar de aflevering van de melding aan het huis kon niet worden bevestigd.',
		rejectedTitle: 'Niet geïmporteerde regels',
		rejectedEntry: 'Regel {number}',
	},
	leave: {
		title: 'Importgegevens weggooien?',
		description:
			'De tot nu toe ingevoerde gegevens en koppelingen gaan verloren. Er worden geen nieuwe uitgaven geïmporteerd.',
		keep: 'Verder bewerken',
		discard: 'Weggooien',
	},
	history: {
		title: 'Eerdere imports',
		loadFailed: 'Eerdere imports konden niet worden geladen.',
		splitwise: 'Splitwise',
		splid: 'Splid',
		tricount: 'Tricount',
		settleup: 'Settle Up',
		screenshot: 'Screenshot',
		other: 'Import',
		description: '{source} van {date}',
		entry: '{count, plural, one {# uitgave} other {# uitgaven}}, {date}',
		by: 'door {author}',
	},
	undo: {
		button: 'Import ongedaan maken',
		title: 'Import ongedaan maken?',
		body: 'Alle uitgaven uit deze import worden verwijderd.',
		confirm: 'Verwijderen',
		actionsAria: 'Meer acties: import {description}',
		cancel: 'Annuleren',
		doneTitle: 'Import ongedaan gemaakt',
		removed: '{count, plural, one {# uitgave is} other {# uitgaven zijn}} verwijderd',
		doneUnknown: 'Import ongedaan gemaakt.',
		done: 'Import ongedaan gemaakt: {count, plural, one {# uitgave} other {# uitgaven}} verwijderd.',
		errors: {
			settled:
				'Sommige delen van deze import zijn al betaald. Verwijder de uitgaven een voor een als ze niet kloppen.',
			notOwner: 'Alleen wie heeft geïmporteerd of een beheerder kan deze import ongedaan maken.',
			notFound: 'Deze import bestaat niet meer.',
			fallback: 'De import kon niet ongedaan worden gemaakt.',
		},
	},
	errors: {
		failedPreview: 'Voorbeeld mislukt',
		failedImport: 'Import mislukt',
		keyUnavailable: 'De import kon niet betrouwbaar worden verzonden. Probeer het opnieuw.',
		rateLimited: 'Te veel importpogingen. Wacht even en probeer het opnieuw.',
		retryLater: 'De import kon nu niet worden verwerkt. Probeer het zo opnieuw.',
		sessionExpired: 'Open het huis opnieuw, zodat je lidmaatschap kan worden geladen.',
		wgUnavailable: 'Het huis is niet gevonden. Open de huidige link van het huis opnieuw.',
		invalidShareCode: 'De link van het huis is ongeldig. Open het huis opnieuw.',
		authInvalidated: 'Je lidmaatschap van het huis ontbreekt. Word opnieuw lid van het huis.',
		memberDeactivated: 'Je lidmaatschap is niet meer actief. Word opnieuw lid van het huis.',
		memberNotInWg:
			'Minstens één koppeling hoort niet meer bij dit huis. Controleer de koppelingen.',
		mappingIncomplete: 'Koppel elke naam aan een huisgenoot.',
		payloadChanged: 'De invoer is na het voorbeeld veranderd. Maak het voorbeeld opnieuw.',
		payloadTooLarge:
			'Het bestand is te groot. Kies een kleiner bestand (CSV tot 5 MB, afbeelding tot 10 MB).',
		tooManyRows:
			'Het bestand heeft te veel rijen (max. 2.000). Splits de export op in meerdere bestanden.',
		emptyPayload: 'Geen uitgaven gevonden. Controleer de inhoud en probeer het opnieuw.',
		noneFromSource: 'In dit bestand staan geen uitgaven uit {source}.',
		rowsUnreadable:
			'Geen enkele rij van het bestand kon worden gelezen. Controleer datum, bedrag en betaler in het bestand.',
		invalidSkipIndexes: 'De selectie is verouderd. Open het voorbeeld opnieuw.',
		previewHashRequired: 'Het voorbeeld ontbreekt. Maak het opnieuw.',
		invalidBody:
			'De importgegevens konden niet worden gelezen. Controleer de export en probeer het opnieuw.',
		payerUnmapped: 'De betaler kon niet worden gekoppeld. Controleer de koppelingen.',
		noValidSplits: 'Geen geldige verdeling gevonden. Controleer de delen.',
		splitSumMismatch: 'De delen komen samen niet op het totaal uit. Controleer het bestand.',
		paidByMustIncludeCaller:
			'Je kunt alleen uitgaven importeren die je zelf hebt betaald of waarin je meedeelt. De beheerder importeert de volledige geschiedenis van het huis.',
		insertFailed: 'Deze regel kon niet worden opgeslagen. Probeer het opnieuw.',
		importInsertFailed: 'De import kon nu niet worden opgeslagen. Probeer het zo opnieuw.',
		fallback: 'De import kon niet worden voltooid. Probeer het opnieuw.',
	},
	recovery: {
		mapping: 'Koppelingen controleren',
		preview: 'Voorbeeld openen',
		input: 'Invoer verbeteren',
		retry: 'Opnieuw proberen',
	},
	rejected: {
		dateInvalid: 'Datum niet leesbaar',
		amountInvalid: 'Bedrag niet leesbaar',
		noParticipants: 'Niemand betrokken',
		payerMissing: 'Betaler ontbreekt',
		multiplePayers: 'Meerdere betalers, voer het handmatig in',
		incomeUnsupported: 'Inkomsten, voer het handmatig in',
		currencyUnsupported: 'Vreemde valuta, alleen EUR wordt geïmporteerd',
		fallback: 'Rij kan niet worden geïmporteerd',
	},
	warnings: {
		quoted: '“{name}”',
		list: '{head}, {tail}',
		unknownColumns:
			'{count, plural, one {Kolom {columns} is niet herkend en genegeerd.} other {Kolommen {columns} zijn niet herkend en genegeerd.}}',
		splitsDrift: 'De verdeling week iets af van het totaal en is automatisch aangepast.',
		splitsDiscarded:
			'De eigen verdeling week te veel af van het totaal en is niet gebruikt. Het bedrag is gelijk verdeeld.',
		paymentRow:
			'Terugbetaling, geen uitgave. Sla deze rij over als je hem niet in de administratie wilt.',
		ocr: 'Uit de afbeelding gelezen: controleer datum, bedrag en betaler. De uitgave is alleen aan de betaler toegewezen, dus er ontstaat geen openstaand bedrag.',
		fallback: 'Controleer deze rij.',
	},
} satisfies Catalog<typeof de>;
