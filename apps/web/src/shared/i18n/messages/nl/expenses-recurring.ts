import type { Catalog } from '../catalog';
import type de from '../de/expenses-recurring';

export default {
	page: {
		title: 'Vaste lasten',
		counter: '{active, number} actief, {total, number} in totaal',
		perMonth: 'Per maand',
		add: 'Vaste last toevoegen',
		skeletonLabel: 'Vaste lasten laden',
		loadError: {
			lead: 'Vaste lasten konden niet worden geladen',
			retry: 'Vaste lasten opnieuw laden',
		},
		boundary: {
			title: 'De vaste lasten laden nu niet',
		},
	},
	deleteDialog: {
		title: 'Vaste last verwijderen?',
		description: '“{description}” wordt verwijderd. Al ingevoerde uitgaven blijven bewaard.',
		cancel: 'Annuleren',
		confirm: 'Verwijderen',
	},
	notice: {
		created: '{name} toegevoegd',
		updated: '{name} opgeslagen',
		resumed: '{name} loopt weer',
		paused: '{name} gepauzeerd',
		undo: 'Ongedaan maken',
		deleted: '{name} verwijderd',
		resumeFailed: '{name} kon niet worden hervat',
		pauseFailed: '{name} kon niet worden gepauzeerd',
		deleteFailed: '{name} kon niet worden verwijderd',
		keyUnavailable:
			'Het sjabloon voor de vaste last kon niet betrouwbaar worden opgeslagen. Probeer het opnieuw.',
	},
	list: {
		next: 'Volgende betalingen',
		paused: 'Gepauzeerd',
		prorated: 'Kosten die minder vaak komen, tellen hierboven mee met hun deel per maand.',
		monthlyPart:
			'{name} telt mee met {amount} per maand.{involved, select, yes { Jouw deel daarvan is {own}.} other {}}',
		emptyTitle: 'Nog geen vaste lasten',
		emptyHint:
			'Voeg toe wat elke maand terugkomt. ManaWG voert het op de vervaldatum in als uitgave.',
		suggestions: 'Suggesties',
		suggestion: {
			rent: 'Huur',
			electricity: 'Stroom',
			internet: 'Internet',
			streaming: 'Netflix',
		},
	},
	missing: {
		row: 'Verdeeld zonder {names}: {what}',
		several: '{count, number} vaste lasten',
		rowDetail: 'Ieders deel bekijken',
		title: 'Toevoegen',
		hint: 'Geldt vanaf de volgende boeking. Geboekte uitgaven blijven zoals ze zijn.',
		each: 'Per persoon {after} in plaats van\u00a0{before}',
		person: '{name}: {after} in plaats van\u00a0{before}',
		newPerson: '{name}: {after}',
		range: '{low} tot\u00a0{high}',
		custom: 'Hier staan eigen bedragen. Pas ze zelf aan.',
		edit: 'Openen',
		add: '{count, plural, one {{name} toevoegen} other {Iedereen toevoegen}}',
		leave: 'Zo laten',
		added: '{names} {count, plural, one {doet} other {doen}} nu mee',
		you: 'Jij ontbreekt hier nog. Je kunt worden toegevoegd door {names}.',
	},
	found: {
		row: '“{name}” toevoegen als vaste last?',
		detail: '{amount}, {count, number} keer ingevoerd met telkens een maand ertussen',
		dismiss: 'Suggestie voor {name} verbergen',
	},
	row: {
		openDetails: 'Details openen:',
		unknownPayer: 'onbekend',
		next: '{payer, select, you {{day}, jij betaalt} other {{day}, {name} betaalt}}',
		status: {
			pausedMovedOut: 'Gepauzeerd, iemand is verhuisd',
			paused: 'Gepauzeerd',
			notBooked: 'Wordt niet ingevoerd',
			overdue: '{payer}, open sinds {date}',
		},
		you: 'Jij',
		interval: '{months, plural, =1 {elke maand} =12 {elk jaar} other {elke # maanden}}',
		ownShare: 'Jouw deel {amount}',
		withoutYou: 'Zonder jou',
		movedOutWillPause: 'Vaste lasten die dan pauzeren: {titles}',
		movedOutPaused:
			'Gepauzeerd omdat een lid dat meedeelt in deze kosten is verhuisd. Pas de delen aan en hervat daarna.',
		movedOutBlocked:
			'Wordt niet ingevoerd omdat een lid dat meedeelt in deze kosten is verhuisd. Pas de delen aan of pauzeer de vaste last.',
		resume: 'Hervatten',
		pause: 'Pauzeren',
		editLabel: '{description} bewerken',
		notAllowed:
			'Alleen wie deze vaste last heeft aangemaakt of een beheerder van het huis kan hem wijzigen, pauzeren of verwijderen.',
	},
	detail: {
		nextBooking: 'Volgende betaling',
		perMonth: 'Per maand',
		edit: 'Bewerken',
		more: 'Meer acties: {description}',
	},
	modal: {
		createTitle: 'Nieuwe vaste last',
		editTitle: 'Vaste last bewerken',
		discardTitle: 'Wijzigingen weggooien?',
		discardBody:
			'Niet-opgeslagen wijzigingen aan deze vaste last gaan verloren als je sluit. Er wordt niets opgeslagen.',
		keepEditing: 'Verder bewerken',
		discard: 'Weggooien',
	},
	form: {
		description: 'Omschrijving',
		descriptionPlaceholder: {
			groceries: 'bijv. Groentepakket',
			household: 'bijv. Schoonmaakhulp',
			housing: 'bijv. Huur',
			leisure: 'bijv. Netflix',
			transport: 'bijv. Deelauto',
			other: 'bijv. Verzekering',
		},
		amount: 'Bedrag per betaling',
		paidBy: 'Betaald door',
		you: 'Jij',
		interval: 'Herhaling',
		every: '{months, plural, =1 {Elke maand} =12 {Elk jaar} other {Elke # maanden}}',
		firstDue: 'Eerste vervaldatum',
		dueEmpty: 'Kies een dag',
		nextDue: 'Volgende vervaldatum',
		missedBookings:
			'Deze dag is al voorbij. {count, plural, one {# gemiste betaling wordt} other {# gemiste betalingen worden}} toegevoegd en het huis krijgt een bericht.',
		create: 'Vaste last toevoegen',
		save: 'Opslaan',
		error: {
			description: 'Vul een korte omschrijving in.',
			dueMissing: 'De vervaldatum ontbreekt.',
			dueOutOfRange: 'Kies een datum van maximaal een jaar terug en maximaal tien jaar vooruit.',
			amountPositive: 'Vul een bedrag boven {zero} in, bijv. {example}.',
			amountDecimals:
				'{digits, plural, =0 {Vul het bedrag in zonder decimalen.} one {Maximaal # decimaal.} other {Maximaal # decimalen.}}',
			amountMax: 'Het bedrag mag maximaal {max} zijn.',
			noMembers: 'Er zijn geen leden.',
			invalidShare:
				'Minstens één deel is ongeldig. Vul een geldig bedrag in of laat het veld leeg.',
			invalidWeight: 'Vul voor minstens één persoon een heel getal van 1 tot 9 in.',
			splitsEmpty: 'De verdeling is leeg. Vul minstens één bedrag in.',
		},
	},
	split: {
		legend: 'Verdeling',
		open: 'Verdeling wijzigen',
		equalSummary: '{count, plural, one {# persoon} other {# personen}}',
		modeLabel: 'Verdeling van deze vaste last',
		equal: 'Gelijk',
		manual: 'Handmatig',
		shares: 'Aandelen',
		weightHint: 'Geef iedereen een gewicht van 1 tot 9. Laat leeg voor geen deel.',
		sumHintNoTotal: 'De delen moeten samen het totaalbedrag zijn.',
		sumHint:
			'{sum} van {total} verdeeld, {state, select, match {klopt} short {nog {amount} open} other {{amount} te veel}}',
	},
	errors: {
		saveCreated: 'De vaste last kon niet worden toegevoegd',
		saveUpdated: 'De vaste last kon niet worden bijgewerkt',
		action: 'De wijziging kon niet worden opgeslagen',
		delete: 'De vaste last kon niet worden verwijderd',
		actionFallback: '{subject}. Probeer het zo nog eens.',
		notOwner:
			'Alleen wie deze vaste last heeft aangemaakt of een beheerder van het huis kan dat doen.',
		gone: 'Deze vaste last bestaat niet meer. Laad de lijst opnieuw.',
		currencyFixed:
			'De valuta van een vaste last kan niet worden gewijzigd. Verwijder hem en maak een nieuwe aan.',
		invalidRequest: 'Het verzoek was ongeldig.',
		memberNotInWg: 'Minstens één lid zit niet meer in dit huis.',
		paidByMustIncludeCaller:
			'Om bedrag, betaler of delen te wijzigen moet je zelf de betaler zijn of een deel boven nul hebben.',
		changedSave:
			'Deze vaste last is intussen als uitgave ingevoerd of gewijzigd. De lijst is opnieuw geladen. Bewerk hem nog eens.',
		changedAction:
			'Deze vaste last is net als uitgave ingevoerd of gewijzigd. De lijst is opnieuw geladen. Probeer het nog eens.',
		amountInvalid: 'Controleer het bedrag.',
		descriptionInvalid: 'Vul een omschrijving in.',
		intervalInvalid: 'Kies een geldig interval.',
		dueDateInvalid: 'Controleer de volgende vervaldatum.',
		splitsMismatch: 'De bedragen kloppen niet: de delen moeten samen precies het totaal zijn.',
		idInvalid: 'Dit item kon niet worden herkend.',
		deleteFailed: 'Laad de lijst opnieuw en controleer of het item nog bestaat.',
	},
} satisfies Catalog<typeof de>;
