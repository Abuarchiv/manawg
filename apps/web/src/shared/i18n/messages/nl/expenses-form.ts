import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Vaste last bewerken',
		editQueuedTemplate: 'Wachtende vaste last bewerken',
		editQueuedExpense: 'Wachtende uitgave bewerken',
		edit: 'Uitgave bewerken',
		add: 'Nieuwe uitgave',
	},
	submit: {
		saveTemplate: 'Vaste last opslaan',
		saveTemplateAria: 'Vaste last opslaan',
		saveAsExpense: 'Opslaan als uitgave',
		save: 'Uitgave opslaan',
		saveAria: 'Uitgave opslaan',
	},
	fields: {
		description: 'Omschrijving',
		descriptionPlaceholder: 'bijv. Weekboodschappen',
		amount: 'Bedrag',
		category: 'Categorie',
		date: 'Datum',
		paidBy: 'Betaald door',
		yourShare: 'Jouw deel',
		dateMissing: 'Kies een datum',
		you: 'Jij',
		payerYou: '{name} (jij)',
		payerLocked: 'Dit kan later niet meer worden gewijzigd.',
	},
	actions: {
		loadServer: 'Serverversie laden',
		keepDraft: 'Mijn concept bewaren',
	},
	draft: {
		replaceTitle: 'Concept weggooien?',
		replaceBody:
			'Wat je nog niet hebt opgeslagen, wordt vervangen door “{description}”. Al opgeslagen uitgaven blijven bewaard.',
		replaceKeep: 'Concept bewaren',
		replaceDiscard: 'Concept weggooien',
		closeTitle: 'Invoer bewaren?',
		closeBody: 'Je kunt later verdergaan.',
		closeContinue: 'Terug naar de uitgave',
		closeDiscard: 'Weggooien',
		closeKeep: 'Bewaren voor later',
		existingKept: 'Je bestaande concept blijft bewaard.',
		replaceWith: 'Concept weggooien en “{description}” gebruiken',
		kept: 'Concept, nog niet opgeslagen',
		clear: 'Wissen',
		notSynced: 'Nog niet gesynchroniseerd. De wijziging wordt verzonden zodra je weer online bent.',
	},
	split: {
		alone: 'Je bent nog alleen. De uitgave telt alleen voor jou, je kunt die later wijzigen.',
		toggleAria: 'Verdeling',
		equal: 'Gelijk',
		equalAria: 'Verdeling: gelijk',
		manual: 'Handmatig',
		manualAria: 'Verdeling: handmatig',
		shares: 'Aandelen',
		sharesAria: 'Verdeling: naar aandelen',
		weightAria: '{self, select, yes {Jij, jouw gewicht} other {Gewicht van {name}}}, 1 tot 9',
		weightHint: 'Geef iedereen een gewicht van 1 tot 9. Laat leeg voor geen deel.',
		lockedHint: 'De delen van wie verhuisd is, blijven zoals ze zijn. De anderen verdelen de rest.',
		movedOut: '(verhuisd)',
		shareAria:
			'{self, select, yes {Jij, jouw deel} other {Deel van {name}}} in {currency, select, EUR {euro} other {{currency}}}',
		shareAriaMovedOut:
			'Deel van {name} in {currency, select, EUR {euro} other {{currency}}}, verhuisd. Het deel blijft ongewijzigd.',
		zeroHint: 'Laat leeg of vul {zero} in voor geen deel.',
		settledShareLocked:
			'Het deel van {name} ({previous}) is al betaald{removed, select, yes {} other {, nu zou het {next} zijn}}. Haal eerst in de uitgave het vinkje bij {name} weg.',
		participantsAria: 'Betrokken personen',
		distribute: 'Rest verdelen',
	},
	extras: {
		addReceipt: 'Toevoegen',
		attached: 'Bijgevoegd',
		receipt: 'Bon',
		repeat: 'Herhalen',
		never: 'Nooit',
		repeatHint: 'Wordt op {date} vanzelf weer ingevoerd en staat dan onder Vaste lasten.',
		readReceipt: 'Bedrag van de bon lezen',
		readingReceipt: 'Bon wordt gelezen…',
		receiptFound: 'Herkend: {details}',
		receiptApply: 'Overnemen',
		receiptNothing: 'Geen bedrag gevonden op de bon.',
		receiptMatches: 'Het bedrag klopt al.',
	},
	duplicate: {
		hint: 'Al ingevoerd? {day}, betaald door {name}: “{title}”',
	},
	blocked: {
		settledShare: 'Het deel van {name} is al betaald.',
		amount: 'Het bedrag klopt nog niet.',
		open: 'Nog {amount} te verdelen',
		tooMuch: '{amount} te veel',
		ownShare: 'Zonder een deel van jou kan alleen {payer} dit invoeren.',
		uploading: 'De bon wordt nog geladen.',
	},
	intervals: {
		monthly: 'maandelijks',
		quarterly: 'elk kwartaal',
		halfYearly: 'elk half jaar',
		yearly: 'jaarlijks',
		everyMonths: 'elke {count} maanden',
	},
	validation: {
		description: 'Vul een korte omschrijving in.',
		date: 'Kies een datum die niet in de toekomst ligt.',
		amountDecimals:
			'{digits, plural, =0 {Vul het bedrag in zonder decimalen.} one {Maximaal # decimaal.} other {Maximaal # decimalen.}}',
		amountTooLarge: 'Het bedrag mag maximaal {max} zijn.',
		amountInvalid: 'Vul een bedrag boven {zero} in, bijv. {example}.',
	},
	notices: {
		receiptUploadFailed: 'De bon kon niet worden geüpload. Probeer het opnieuw of verwijder hem.',
		draftBroken:
			'Dit concept kan niet meer aan de uitgave worden gekoppeld. Open de oorspronkelijke uitgave opnieuw of gooi het concept weg.',
		draftBrokenKept:
			'Dit concept kan niet meer aan de uitgave worden gekoppeld. Je invoer blijft bewaard; open de oorspronkelijke uitgave opnieuw of gooi het concept weg.',
		reloadFailed: 'De lijst kon niet opnieuw worden geladen. Probeer het zo nog eens.',
		conflict:
			'Deze uitgave is intussen gewijzigd. Laad de lijst opnieuw en kies dan welke versie klopt.',
		templateUnavailable:
			'Deze vaste last is nu niet beschikbaar. Vernieuw de pagina en probeer het opnieuw.',
		saved: 'Uitgave opgeslagen.',
		updated: 'Uitgave bijgewerkt.',
		savedLent:
			'{count, plural, one {Opgeslagen. Je hebt {amount} voorgeschoten voor {name}.} other {Opgeslagen. Je hebt {amount} voorgeschoten voor {count} personen.}}',
		savedOwe: 'Opgeslagen. Jouw deel: {amount}.',
		savedOwn: 'Opgeslagen. Alleen voor jou, niets te verrekenen.',
		noMoneyMoved: 'Betalen gebeurt buiten de app.',
		repeatSaved: 'Staat nu ook onder Vaste lasten.',
		repeatFailed:
			'De uitgave is opgeslagen, maar niet onder Vaste lasten. Voeg hem daar nog een keer toe.',
		keyUnavailableExpense: 'De uitgave kon niet betrouwbaar worden verzonden. Probeer het opnieuw.',
		keyUnavailableRecurring:
			'De uitgave van de vaste last kon niet betrouwbaar worden verzonden. Probeer het opnieuw.',
		keyUnavailableTemplate:
			'De vaste last kon niet betrouwbaar worden opgeslagen. Probeer het opnieuw.',
		recurringQueued:
			'Uitgave offline in de wachtrij gezet. De vaste last verandert pas als je weer online bent.',
		recurringQueueBlocked:
			'Offline opslag is geblokkeerd. De uitgave van de vaste last kon niet in de wachtrij worden gezet en is teruggedraaid.',
		recurringBooked: 'Uitgave van de vaste last ingevoerd.',
		templateSavedOffline: 'De vaste last wacht op verbinding.',
		templateGoneRemoved: 'Deze vaste last bestaat niet meer.',
		templateUpdated: 'Vaste last bijgewerkt.',
		templateSaved: 'Vaste last opgeslagen.',
		queueBlockedDraft:
			'Offline opslag is geblokkeerd. Laat het concept open en probeer het later opnieuw.',
		offlineDraftCleanupFailed:
			'Offline opgeslagen, maar het oude concept kon niet worden verwijderd. Controleer de offline wachtrij.',
		draftCleanupFailed: 'Opgeslagen, maar het oude offline concept kon niet worden verwijderd.',
		queueEditAlreadySent: 'De invoer is al verzonden. Controleer de lijst.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'Het verzoek was ongeldig.',
		splitSumMismatch: 'De bedragen kloppen niet. De delen moeten samen precies het totaal zijn.',
		paidByMustIncludeCaller:
			'Als je een uitgave voor iemand anders invoert, moet je eigen deel meer dan nul zijn.',
		notTemplateOwner:
			'Alleen wie deze vaste last heeft aangemaakt of een beheerder van het huis kan hem wijzigen of verwijderen.',
		recurringNotFound: 'Deze vaste last bestaat niet meer. Laad de uitgaven opnieuw.',
		editedExpenseDeleted:
			'De oorspronkelijke uitgave is verwijderd. Je niet-opgeslagen wijzigingen blijven in het concept; je kunt ze kopiëren of het concept weggooien.',
		save: {
			subject: 'De uitgave kon niet worden opgeslagen',
			amountInvalid: 'Het bedrag is ongeldig.',
			descriptionInvalid: 'De omschrijving moet 1 tot {max} tekens lang zijn.',
			currencyInvalid: 'De valuta is ongeldig.',
			imageInvalid: 'De bijlage is ongeldig.',
			imageRemoved: 'De bijlage is verwijderd. Upload hem opnieuw.',
			expectedUpdatedAtInvalid: 'Laad de lijst opnieuw en probeer het nog eens.',
			occurredAtInvalid: 'Controleer de datum van de uitgave.',
			splitsDuplicateDebtor:
				'In de verdeling staat iemand twee keer. Elke persoon mag maar één keer voorkomen.',
			notPayer: 'Alleen de betaler kan deze uitgave bewerken.',
			hasSettledShares:
				'Een deel is al betaald, dus bedrag en verdeling blijven zoals ze zijn; omschrijving, datum en categorie kun je nog wel wijzigen.',
			recurringPaused: 'Deze vaste last is gepauzeerd. Hervat hem onder Vaste lasten.',
			recurringAdvanced:
				'Deze vaste last is al ingevoerd voor deze vervaldatum. Laad de uitgaven opnieuw en controleer de lijst.',
			recurringChanged:
				'Deze vaste last is intussen gewijzigd. De lijst is opnieuw geladen: controleer bedrag en verdeling en voer hem dan opnieuw in.',
			memberNotInWg: 'Minstens één lid zit niet meer in dit huis.',
			insertFailed: 'Controleer de uitgavenlijst en probeer het opnieuw.',
			splitInsertFailed:
				'De uitgave kon niet volledig worden opgeslagen: laad de uitgaven opnieuw en controleer de verdeling.',
			fetchFailed:
				'De uitgave is mogelijk opgeslagen: laad de uitgaven opnieuw en controleer de uitgave.',
		},
		template: {
			subject: 'De vaste last kon niet worden opgeslagen',
			memberNotInWg: 'Minstens één lid van deze vaste last zit niet meer in dit huis.',
			insertFailed: 'Controleer de lijst en probeer het opnieuw.',
			updateFailed:
				'De vaste last kon niet worden bijgewerkt: laad de uitgaven opnieuw en controleer hem.',
			amountInvalid: 'Controleer het bedrag.',
			descriptionInvalid: 'Vul een omschrijving in.',
			intervalInvalid: 'Kies een geldig interval.',
			dueDateInvalid: 'Controleer de volgende vervaldatum.',
			changed:
				'Deze vaste last is net gebruikt of gewijzigd. Laad de uitgaven opnieuw en bewerk hem nog eens.',
		},
		templateDelete: {
			subject: 'De vaste last kon niet worden verwijderd',
			idInvalid: 'Deze vaste last kon niet worden herkend.',
			deleteFailed: 'Laad de uitgaven opnieuw en controleer of hij nog bestaat.',
		},
		advance: {
			alreadyAdvanced:
				'De uitgave is ingevoerd, maar de vaste last was al doorgeschoven naar de volgende vervaldatum. Controleer of hij niet dubbel is ingevoerd.',
			updateFailed:
				'De uitgave is ingevoerd, maar de vaste last kon niet worden doorgeschoven naar de volgende vervaldatum. Laad de uitgaven opnieuw en controleer die datum.',
			generic:
				'De uitgave is ingevoerd, maar de vaste last kon niet worden doorgeschoven naar de volgende vervaldatum. Controleer hem later nog eens.',
		},
		split: {
			invalidShare:
				'Minstens één deel is ongeldig. Vul een geldig bedrag in of laat het veld leeg.',
			invalidWeight: 'Vul voor minstens één persoon een heel getal van 1 tot 9 in.',
			empty: 'Vul minstens één bedrag in.',
			noMembers: 'Kies minstens één betrokken persoon.',
		},
	},
} satisfies Catalog<typeof de>;
