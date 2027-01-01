import type { Catalog } from '../catalog';
import type de from '../de/shopping';

export default {
	errorPage: {
		title: 'De boodschappen laden nu niet',
	},
	page: {
		supplies: {
			title: 'Voorraad',
			empty: 'Zie in één oogopslag wat er in huis is',
			full: '{count, plural, one {# artikel} other {# artikelen}}',
		},
		title: 'Boodschappen',
		reload: 'Lijst opnieuw laden',
	},
	load: { list: 'De boodschappenlijst kon niet worden geladen' },
	trip: {
		action: 'Ik ga boodschappen doen',
		told: 'De anderen weten het',
		nobody: 'Niemand krijgt nu deze melding. Vraag de anderen liever rechtstreeks.',
		unsure: 'Het is niet zeker of het bericht is aangekomen.',
		offline: 'Hiervoor heb je verbinding nodig.',
		failed: 'Kon niet worden verzonden. Probeer het zo nog eens.',
		behind:
			'{self, select, yes {Jij staat het meest in het rood en bent aan de beurt om te betalen.} other {{name} staat het meest in het rood en is aan de beurt om te betalen.}}',
		ask: 'Vragen in de chat',
		askDraft: 'Ik ga boodschappen doen. Hebben jullie nog iets nodig?',
	},
	suggestions: {
		lowStock: 'Bijna op',
		frequent: 'Vaak gekocht',
		earlier: 'Eerder gekocht',
		staples: 'Suggesties',
		quick: { milk: 'Melk', bread: 'Brood', coffee: 'Koffie', toiletPaper: 'Wc-papier' },
		addAria: '{name} toevoegen',
		added: '{name} toegevoegd.',
	},
	list: {
		sectionLabel: 'Boodschappen',
		showMore: 'Meer tonen ({count, number})',
		bought: '{count, number} gekocht',
		clearBought: 'Alles verwijderen',
		clearBoughtAria: 'Alles verwijderen ({count, number} gekocht)',
	},
	stage: {
		count: '{count, number}',
		open: '{count, plural, one {artikel te kopen} other {artikelen te kopen}}',
		allBought: 'Alles gekocht',
		empty: 'De lijst is leeg',
		next: 'Wat ontbreekt er nog?',
		byYou: 'waarvan {count, number} door jou',
	},
	row: {
		checkReopenAria: '{name} terug op de lijst zetten',
		checkCompleteAria: '{name} als gekocht markeren',
		saving: 'Opslaan…',
		sentLater: 'Wordt later verzonden',
		addedBy: '{who, select, self {Toegevoegd door jou} other {Toegevoegd door {name}}}',
		boughtBy: '{who, select, self {door jou} other {door {name}}}',
		actionsAria: 'Acties voor artikel: {name}',
	},
	sheet: {
		name: 'Naam',
		quantity: 'Aantal (optioneel)',
		addedBy: 'Toegevoegd door',
		boughtBy: 'Gekocht door',
		you: 'Jou',
		save: 'Opslaan',
		saving: 'Opslaan…',
		markBought: 'Als gekocht markeren',
		reopen: 'Terug op de lijst',
		menuAria: 'Meer acties: {name}',
		remove: 'Artikel verwijderen',
		removeTitle: '“{name}” definitief verwijderen?',
		removeBody: 'Dit kan niet ongedaan worden gemaakt.',
		removeConfirm: 'Definitief verwijderen',
		removing: 'Verwijderen…',
		cannotRemove:
			'{known, select, yes {Alleen {name} of een beheerder kan dit artikel verwijderen.} other {Alleen een beheerder kan dit artikel verwijderen.}}',
	},
	paste: {
		title: 'Lijst plakken',
		confirm: '{count, number} toevoegen',
		asText: 'Als tekst plakken',
		skipped: 'Al op de lijst: {names}',
		rest: 'Nog {count, plural, one {# artikel} other {# artikelen}}: plak de lijst daarna opnieuw.',
		nothingNew: 'Dit staat allemaal al op de lijst.',
	},
	addBar: {
		placeholder: 'Artikel toevoegen',
		example: 'bijv. 2 avocado’s',
		nameAria: 'Naam van artikel',
		addAria: 'Artikel toevoegen',
	},
	receipt: {
		inCart: '{count, number} in mandje',
		cta: 'Uitgave toevoegen',
		dismiss: 'Niet nu',
		description: 'Boodschappen: {names}',
	},
	skeleton: { loadingAria: 'Boodschappenlijst laden' },
	clearDialog: {
		title: 'Gekochte artikelen verwijderen?',
		description:
			'{count, plural, one {# gekocht artikel wordt} other {# gekochte artikelen worden}} definitief verwijderd voor het hele huis. Open artikelen blijven staan.',
		cancel: 'Annuleren',
		confirm: 'Verwijderen',
	},
	errors: {
		sentence: '{subject}.',
		addSubject: 'Het artikel kon niet worden opgeslagen',
		nameInvalid: 'De naam moet 1 tot {max} tekens lang zijn.',
		quantityInvalid: 'Het aantal mag maximaal {max} tekens lang zijn.',
		statusInvalid: 'De status is niet geldig.',
		requestInvalid: 'Het verzoek was niet geldig.',
		insertFailed: 'Controleer de boodschappenlijst en probeer het opnieuw.',
		addFallback: 'Het artikel kon niet worden toegevoegd. Probeer het zo nog eens.',
		idInvalid: 'Dit artikel kan niet meer worden herkend.',
		subjectChecked: '“{name}” kon niet worden afgevinkt',
		subjectReopened: '“{name}” kon niet terug op de lijst worden gezet',
		subjectRemoved: '“{name}” kon niet worden verwijderd',
		subjectChanged: '“{name}” kon niet worden gewijzigd',
		actionFallback: '{subject}. Probeer het zo nog eens.',
		duplicate: '“{name}” staat al open op de lijst.',
		duplicateWithQuantity:
			'“{name}” staat al open op de lijst. Tik op het artikel om het aantal te wijzigen.',
		onList:
			'Al op de lijst: {names}.{amounts, select, yes { Nieuwe aantallen zijn niet overgenomen. Tik op een artikel om ze te wijzigen.} other {}}',
		clearNotAdmin: 'Alleen beheerders kunnen gekochte artikelen voor het hele huis verwijderen.',
		clearSubject: 'De gekochte artikelen konden niet worden verwijderd',
	},
	toggle: {
		itemGone: 'Dit artikel bestaat niet meer en is van je lijst gehaald.',
		queueBlocked:
			'Deze browser kan zonder internet niets opslaan. De wijziging is niet doorgevoerd.',
		statusChanged: 'De status van het artikel is gewijzigd. Bekijk de bijgewerkte lijst.',
		pendingChange:
			'“{name}” heeft een wijziging die nog niet is verzonden. Je vindt die in de instellingen onder “Gegevens”.',
		versionMissing: 'Het artikel wordt bijgewerkt. Controleer de lijst en probeer het opnieuw.',
		keyUnavailable: 'De status kon niet betrouwbaar worden opgeslagen. Probeer het opnieuw.',
	},
	removal: {
		storageBlocked:
			'De browser blokkeert de opslag voor deze pagina. Het artikel kon niet worden verwijderd.',
		notAllowed:
			'Alleen wie het artikel heeft toegevoegd of een beheerder van het huis kan het verwijderen.',
		cleared: 'Gekochte artikelen verwijderd.',
	},
	edit: {
		nameEmpty: 'De naam mag niet leeg zijn.',
		waitingForSync: 'Dit artikel is nog niet verzonden. Daarna kun je het bewerken.',
		versionMissing: 'Het artikel wordt bijgewerkt. Probeer het zo nog eens.',
		changed: 'Het artikel is gewijzigd. Bekijk de bijgewerkte versie en probeer het opnieuw.',
		needsConnection: 'Om te bewerken heb je verbinding nodig.',
	},
	add: {
		keyUnavailable: 'Het artikel kon niet betrouwbaar worden opgeslagen. Probeer het opnieuw.',
		retryHint:
			'Het artikel kon niet worden toegevoegd. Kijk of het al op de lijst staat en probeer het dan opnieuw.',
		queueBlocked:
			'Deze browser kan zonder internet niets opslaan. Laat de tekst staan en probeer het later opnieuw.',
		draftCleanupFailedOffline:
			'Opgeslagen, maar het oude concept kon niet worden verwijderd. Je vindt het in de instellingen onder “Gegevens”.',
		draftCleanupFailed: 'Opgeslagen, maar het oude concept kon niet worden verwijderd.',
		queueEditAlreadySent: 'Het artikel is al verzonden. Controleer de lijst.',
		deliveryFailed: 'Opgeslagen. Niet alle pushmeldingen konden worden verzonden.',
		deliveryUnknown: 'Opgeslagen. De bezorging van de pushmeldingen kon niet worden bevestigd.',
	},
} satisfies Catalog<typeof de>;
