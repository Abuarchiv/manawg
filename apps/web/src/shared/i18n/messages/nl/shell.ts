import type { Catalog } from '../catalog';
import type de from '../de/shell';
import standalone from './standalone';

export default {
	back: 'Terug',
	install: {
		title: 'ManaWG als app',
		done: 'Begrepen',
		ios: {
			push: 'Op iPhone en iPad kan ManaWG je alleen vanaf het beginscherm herinneren.',
			share: {
				title: 'Tik op “Deel”',
				detail: 'In nieuwere versies van Safari staat dit in het menu van de adresbalk.',
			},
			home: {
				title: 'Kies “Zet op beginscherm”',
				detail: 'Verder naar beneden, in sommige versies onder “Toon meer”.',
			},
			add: {
				title: 'Tik op “Voeg toe”',
				detail: 'Als je de app voor het eerst opent, log je nog een keer in.',
			},
		},
		android: {
			menu: { title: 'Open het menu', detail: 'De drie puntjes rechtsboven in Chrome.' },
			install: {
				title: 'Kies “App installeren”',
				detail: 'In sommige versies heet dit “Toevoegen aan startscherm”.',
			},
			confirm: { title: 'Tik op “Installeren”' },
		},
		desktop: {
			install: {
				title: 'Klik op het pictogram in de adresbalk',
				detail:
					'Of kies “ManaWG installeren” in het browsermenu. In Safari op de Mac: Archief, “Voeg toe aan Dock”.',
			},
			confirm: { title: 'Klik op “Installeren”' },
		},
	},
	installPrompt: {
		label: 'App installeren',
		title: 'ManaWG als app',
		description: 'Zonder browserbalk',
		reminds: 'Zodat ManaWG je kan herinneren',
		dismiss: 'Installatietip verbergen',
		install: 'Installeren',
	},
	pushPriming: {
		enabled: 'Meldingen staan aan.',
		label: 'Meldingen aanzetten',
		title: 'Een melding krijgen als jij aan de beurt bent of iemand schrijft?',
		example: {
			due: 'Vandaag ben jij aan de beurt',
			dueFrom: 'Schoonmaak',
			message: 'Nieuw bericht',
			messageFrom: 'Chat',
		},
		enable: 'Aanzetten',
		dismiss: 'Niet nu',
	},
	header: {
		startLabel: '{name} – Start',
		settingsLabel: 'Account- en huisinstellingen openen',
	},
	nav: {
		label: 'Hoofdnavigatie van het huis',
		home: 'Start',
		plan: 'Plan',
		shopping: 'Boodschappen',
		shoppingTab: 'Lijst',
		supplies: 'Voorraad',
		finance: 'Geld',
		fixedCosts: 'Vaste lasten',
		noticeboard: 'Prikbord',
		chat: 'Chat',
		calendar: 'Agenda',
		settings: 'Instellingen',
		activity: 'Activiteit',
		reminders: 'Herinneringen',
		statement: 'Overzicht',
		notifications: 'Meldingen',
		access: 'Toegang',
		data: 'Gegevens',
	},
	create: {
		label: 'Nieuw',
		post: 'Bericht',
		chore: 'Taak',
		event: 'Afspraak',
		expense: 'Uitgave',
	},
	counter: {
		status:
			'{state, select, loading {Aantal wordt geladen} unavailable {Aantal niet beschikbaar} other {{overflow, select, yes {meer dan 99} other {{count}}} {hint, select, unread {ongelezen} other {voor jou te doen}}{stale, select, yes {, mogelijk verouderd} other {}}}}',
		labelled: '{label}, {status}',
	},
	backLink: { label: 'Terug naar {label}' },
	imagePreview: {
		dialog: 'Voorbeeld van {label}',
		close: 'Voorbeeld van {label} sluiten',
		alt: '{label} vergroot',
		zoomIn: '{label} vergroten',
		zoomOut: '{label} verkleinen',
	},
	ui: {
		confirm: 'Bevestigen',
		cancel: 'Annuleren',
		close: 'Sluiten',
		loading: 'Laden',
		showPassword: 'Wachtwoord tonen',
		hidePassword: 'Wachtwoord verbergen',
		dismissToast: 'Melding sluiten',
		undo: 'Ongedaan maken',
		toasts: 'Meldingen',
		scrollToEnd: 'Naar het einde scrollen',
		scrollToStart: 'Naar het begin scrollen',
	},
	upload: {
		missingPending:
			'De afbeelding is niet meer op dit apparaat te vinden. Verwijder de tijdelijke aanduiding en kies de afbeelding opnieuw.',
		failed: 'De afbeelding kon niet worden geüpload',
		failedRetry: 'De afbeelding kon niet worden geüpload. Probeer het opnieuw.',
		invalidFile: 'Het bestand of bestandstype is niet geldig.',
		invalidType: 'Kies een JPG-, PNG-, WebP- of HEIC-bestand.',
		tooLarge: 'De afbeelding is te groot.',
		notConfigured: 'Afbeeldingen uploaden is nog niet ingesteld.',
		rateLimited: 'Te veel uploads. Probeer het zo nog eens.',
		invalidRequest: 'Het verzoek was niet geldig.',
		rejected: 'Het bestand is geweigerd. Verwijder de afbeelding en kies deze opnieuw.',
		networkUnstable:
			'Afbeelding staat klaar. Het uploaden begint vanzelf zodra de verbinding weer stabiel is.',
		retryWhenStable:
			'Afbeelding staat klaar en wordt opnieuw geüpload zodra de verbinding stabiel is.',
		chooseImage: 'Kies een afbeelding.',
		chooseType: 'Kies een JPG-, PNG-, WebP- of HEIC-bestand.',
		heicUnsupported: 'Dit apparaat kan HEIC niet omzetten. Kies een JPG.',
		processFailed: 'De afbeelding kon niet worden verwerkt.',
		tooBig: 'Afbeelding te groot (max. {max} MB). Kies een kleinere afbeelding.',
		cacheFailed: 'De afbeelding kon niet voor later worden bewaard. Probeer het later opnieuw.',
		offlineQueued: 'Afbeelding staat klaar. Het uploaden begint vanzelf zodra je weer online bent.',
		receiptImage: 'Foto van de bon',
		postImage: 'Afbeelding bij bericht',
		altPrepared: '{label} klaargezet',
		altUploaded: '{label} geüpload',
		preparing: 'Afbeelding voorbereiden…',
		offlineReady: 'Wordt later geüpload',
		enlarge: '{label} groter bekijken',
		removeImage: '{label} verwijderen',
		uploading: 'Uploaden…',
		addImage: 'Foto toevoegen',
		formats: 'JPG, PNG, WebP of HEIC, tot {max} MB',
		chooseLabel: 'Afbeelding kiezen',
	},
	inviteShare: {
		limitReached:
			'Er zijn al {max, number} actieve uitnodigingen. Trek er een in voordat je een nieuwe maakt.',
		rateLimited: 'Te veel uitnodigingen tegelijk. Probeer het zo nog eens.',
		createFailed: 'De uitnodiging kon niet worden gemaakt',
		createFailedRetry: 'De uitnodiging kon niet worden gemaakt. Probeer het opnieuw.',
		text: 'Kom bij ons huis “{wgName}” op ManaWG: {url}\nGedeelde uitgaven, schoonmaakrooster en boodschappenlijst. Gratis, zonder reclame.\n(De link is {days, plural, one {# dag} other {# dagen}} geldig.)',
	},
	inviteMail: {
		emailInvalid: 'Dat lijkt geen e-mailadres te zijn.',
		limitReached:
			'Er zijn al {max, number} actieve uitnodigingen. Trek er een in voordat je een nieuwe verstuurt.',
		rateLimited: 'Te veel uitnodigingen tegelijk. Probeer het over een uur opnieuw.',
		mailUnavailable: 'De e-mail kon niet worden verzonden. Deel in plaats daarvan de link.',
		failed: 'Dat is niet gelukt. Probeer het opnieuw.',
		duplicate:
			'Dit adres heeft vandaag al een uitnodiging ontvangen. Deel in plaats daarvan de link.',
		unconfirmed:
			'De uitnodiging is waarschijnlijk onderweg, maar de bezorging is niet bevestigd. Komt ze niet aan, deel dan de uitnodigingslink.',
		sent: 'De uitnodiging aan {email} is onderweg.',
		label: 'Uitnodigen per e-mail',
		placeholder: 'naam@voorbeeld.nl',
		sending: 'Uitnodiging versturen…',
		send: 'Uitnodiging versturen',
		submit: 'Versturen',
		privacy: 'Het adres wordt alleen voor deze ene e-mail gebruikt.',
	},
	sessionBanner: {
		title: 'Je bent uitgelogd',
		detail: 'Log in en ga hier verder',
		signIn: 'Inloggen',
	},
	offlineBanner: {
		offline: 'Je bent offline',
		waiting: '{count, plural, one {# wijziging wacht} other {# wijzigingen wachten}}',
		unsent: 'Nog niet verzonden',
		notSent: 'Niet gelukt, blijft bewaard',
		backOnline: 'Weer online',
		sending: 'Wijzigingen verzenden',
		check: '{count, plural, one {# wijziging nakijken} other {# wijzigingen nakijken}}',
		reviewLabel: 'Wachtende wijzigingen bekijken',
		review: 'Bekijken',
		sendingLabel: 'Wijzigingen verzenden',
		sendNowLabel: 'Wijzigingen nu verzenden',
		sendNow: 'Verzenden',
	},
	deactivate: {
		adminRequired:
			'{mode, select, leave {Geef eerst de beheerdersrol aan een actief lid, daarna kun je het huis verlaten. Wil je alleen op dit apparaat uitloggen, gebruik dan hierboven “Uitloggen”.} other {Alleen actieve beheerders kunnen andere leden deactiveren. Beheerders zelf kunnen niet worden gedeactiveerd. Vraag een actieve beheerder.}}',
		saveFailed:
			'{mode, select, leave {Het huis verlaten is niet gelukt. Je lidmaatschap blijft zoals het is. Probeer het opnieuw.} other {De verhuizing kon niet worden opgeslagen. Probeer het opnieuw.}}',
		title: '{mode, select, leave {Dit huis verlaten?} other {{name} als verhuisd markeren?}}',
		description:
			'{mode, select, leave {Je lidmaatschap van dit huis wordt gedeactiveerd. Je invoer en openstaande saldi blijven bewaard. Een actieve beheerder kan je later weer activeren.} other {{name} verliest de toegang tot dit huis. De geschiedenis en openstaande saldi blijven bewaard. Een actieve beheerder kan de toegang later weer activeren.}}',
		checking: 'Openstaande saldi controleren…',
		loadFailed:
			'De openstaande saldi konden niet worden geladen. {mode, select, leave {Je kunt toch vertrekken.} other {Je kunt de verhuizing toch doorvoeren.}}',
		none: 'Geen openstaande saldi.',
		remain:
			'Openstaande saldi blijven bestaan na {mode, select, leave {het vertrek} other {de verhuizing}}:',
		finalMail:
			'{mode, select, leave {Je krijgt per e-mail een laatste overzicht van je openstaande saldi.} other {{name} krijgt per e-mail een laatste overzicht van de openstaande saldi.}}',
		cancelLeaveLabel: 'Huis verlaten annuleren',
		confirmLeaveLabel: 'Het huis verlaten',
		confirm: '{mode, select, leave {Verlaten} other {Als verhuisd markeren}}',
	},
	wgProvider: {
		loading: 'Laden',
		notLoaded: 'Het huis laadt nu niet',
		loadFailed: 'Probeer het zo nog eens.',
		offlineWaiting: 'Het laadt vanzelf zodra je weer online bent.',
		retrying: 'Laden…',
		retry: 'Opnieuw laden',
		sessionEnded: {
			title: 'Je bent uitgelogd',
			body: 'Log in om hier verder te gaan.',
			action: 'Inloggen',
		},
		noAccess: {
			title: 'Je zit niet meer in dit huis',
			body: 'Je bent verhuisd of het huis is verwijderd.',
			action: 'Naar mijn huizen',
		},
	},
	errorPage: {
		...standalone.errorPage,
		details: 'Foutdetails',
		reload: 'Opnieuw laden',
		tryAgainBody: 'Probeer het opnieuw.',
		wgTitle: 'De startpagina laadt nu niet',
		body: 'Probeer het zo nog eens.',
	},
	notFound: {
		title: 'Pagina niet gevonden',
		description: 'Controleer de link of ga terug naar de startpagina.',
		toHome: 'Naar de startpagina',
	},
	wgNotFound: {
		title: 'Huis niet gevonden',
		description: 'De code van 8 tekens klopt niet of het huis is verwijderd.',
		create: 'Huis aanmaken of deelnemen',
	},
	loading: { wgPage: 'Huispagina wordt geladen' },
} satisfies Catalog<typeof de>;
