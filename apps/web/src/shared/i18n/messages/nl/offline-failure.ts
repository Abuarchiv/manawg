import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'Geen verbinding',
		detail: 'Wordt verzonden zodra je weer online bent.',
	},
	rateLimited: {
		title: 'Even wachten',
		detail: 'Dat was te veel tegelijk, zo wordt het opnieuw geprobeerd.',
	},
	tooLarge: {
		title: 'Te groot',
		detail: 'De foto of de tekst is te groot.',
	},
	accessMissing: {
		title: 'Geen toegang',
		detail: 'Je hebt nu geen toegang tot dit huis.',
	},
	sessionExpired: {
		title: 'Uitgelogd',
		detail: 'Log in, dan wordt het verzonden.',
	},
	targetGone: {
		title: 'Niet meer aanwezig',
		detail: 'Dit item bestaat niet meer in het huis.',
	},
	serverNotReady: {
		title: 'Nu niet bereikbaar',
		detail: 'ManaWG is nu niet bereikbaar, zo wordt het opnieuw geprobeerd.',
	},
	syncFailed: {
		title: 'Niet verzonden',
		detail: 'Dat is niet gelukt, later wordt het opnieuw geprobeerd.',
	},
	rejected: {
		title: 'Niet geaccepteerd',
		detail: 'De invoer is zo niet geaccepteerd.',
	},
	maintenance: {
		title: 'Onderhoud',
		detail: 'ManaWG is in onderhoud, daarna wordt het verzonden.',
	},
	memberInvalid: {
		title: 'Niet meer in het huis',
		detail: 'Je zit niet meer in dit huis.',
	},
	movedOut: {
		title: 'Verhuisd',
		detail: 'Je staat in dit huis als verhuisd.',
	},
	memberInAction: {
		title: 'Iemand is verhuisd',
		detail: 'Iemand in deze invoer zit niet meer in het huis.',
	},
	flatLinkInvalid: {
		title: 'Link niet meer geldig',
		detail: 'De link naar dit huis is niet meer geldig.',
	},
	templateMissing: {
		title: 'Vaste last verwijderd',
		detail: 'Deze vaste last bestaat niet meer.',
	},
	recurringPaused: {
		title: 'Vaste last gepauzeerd',
		detail: 'Deze vaste last is intussen gepauzeerd.',
	},
	shoppingMissing: {
		title: 'Niet meer op de lijst',
		detail: 'Dit staat niet meer op de boodschappenlijst.',
	},
	templateChanged: {
		title: 'Vaste last gewijzigd',
		detail: 'Iemand heeft deze vaste last intussen gewijzigd.',
	},
	shoppingChanged: {
		title: 'Artikel gewijzigd',
		detail: 'Iemand heeft dit intussen op de boodschappenlijst gewijzigd.',
	},
	choreChanged: {
		title: 'Taak gewijzigd',
		detail: 'De taak is intussen gedaan of iemand anders is aan de beurt.',
	},
	choreMissing: {
		title: 'Taak verwijderd',
		detail: 'De taak staat niet meer in het schoonmaakrooster.',
	},
	expenseChanged: {
		title: 'Uitgave gewijzigd',
		detail: 'Iemand heeft de uitgave intussen gewijzigd.',
	},
	expenseSettled: {
		title: 'Al vereffend',
		detail: 'Een deel van de uitgave is al vereffend.',
	},
	recurringAdvanced: {
		title: 'Al toegevoegd',
		detail: 'Deze vaste last staat al bij de uitgaven.',
	},
	expenseMissing: {
		title: 'Uitgave verwijderd',
		detail: 'De uitgave bestaat niet meer.',
	},
	splitMissing: {
		title: 'Deel verwijderd',
		detail: 'Het deel bestaat niet meer.',
	},
	imageInvalid: {
		title: 'Controleer de foto',
		detail: 'De foto kan niet worden geüpload.',
	},
	amountInvalid: {
		title: 'Controleer het bedrag',
		detail: 'Het bedrag klopt niet.',
	},
	currencyInvalid: {
		title: 'Controleer de valuta',
		detail: 'Deze valuta kan hier niet worden gebruikt.',
	},
	splitsInvalid: {
		title: 'Controleer de verdeling',
		detail: 'De verdeling past niet bij het bedrag.',
	},
	entryInvalid: {
		title: 'Controleer de invoer',
		detail: 'Er ontbreekt iets in de invoer of er klopt iets niet.',
	},
	kindInvalid: {
		title: 'Controleer de categorie',
		detail: 'Het prikbord heeft deze categorie niet.',
	},
	sourceInvalid: {
		title: 'Controleer de link',
		detail: 'De link in het bericht is niet meer geldig.',
	},
	quantityInvalid: {
		title: 'Controleer de hoeveelheid',
		detail: 'De hoeveelheid is te lang.',
	},
	dateInvalid: {
		title: 'Controleer de datum',
		detail: 'De datum klopt niet.',
	},
	absenceOverlaps: {
		title: 'Al afwezig',
		detail: 'Deze persoon staat in die periode al als afwezig genoteerd.',
	},
	actionInvalid: {
		title: 'Controleer de invoer',
		detail: 'De invoer past niet bij de nieuwe appversie, voer die opnieuw in.',
	},
	targetInvalid: {
		title: 'Controleer de invoer',
		detail: 'Het bijbehorende item is niet gevonden.',
	},
	statusInvalid: {
		title: 'Controleer de status',
		detail: 'Afvinken is niet gelukt.',
	},
	intervalInvalid: {
		title: 'Controleer het interval',
		detail: 'De tijd tussen de data klopt niet.',
	},
	reasonInvalid: {
		title: 'Controleer de reden',
		detail: 'De reden is te lang.',
	},
	choreIncomplete: {
		title: 'Misschien al gedaan',
		detail: 'De taak is misschien al afgevinkt, kijk in het schoonmaakrooster.',
	},
	expenseIncomplete: {
		title: 'Misschien al opgeslagen',
		detail: 'De uitgave is misschien al opgeslagen, kijk bij de uitgaven.',
	},
	saveUnconfirmed: {
		title: 'Misschien al opgeslagen',
		detail: 'De invoer is misschien al opgeslagen, kijk het na in het huis.',
	},
	removeUnconfirmed: {
		title: 'Misschien al verwijderd',
		detail: 'Het item is misschien al verwijderd, kijk het na in het huis.',
	},
	updateUnconfirmed: {
		title: 'Misschien al gewijzigd',
		detail: 'De wijziging is misschien al opgeslagen, kijk het na in het huis.',
	},
} satisfies Catalog<typeof de>;
