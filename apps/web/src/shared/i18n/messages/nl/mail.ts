import type { Catalog } from '../catalog';
import type de from '../de/mail';

export default {
	shell: {
		linkFallback: 'Werkt de knop niet: {url}',
		legalNotice: 'Colofon',
		privacy: 'Privacyverklaring',
		changeSettings: 'Instellingen wijzigen',
		unsubscribe: 'Afmelden',
	},
	welcome: {
		subject: 'Welkom bij ManaWG',
		preheader: 'Drie stappen, dan draait jullie huis.',
		title: 'Je account staat klaar.',
		intro:
			'{named, select, yes {Hallo {firstName}. } other {}}ManaWG houdt uitgaven, schoonmaakrooster, boodschappen en afspraken voor iedereen in huis op één plek bij.',
		stepCreate: 'Maak een huis aan of neem deel met een uitnodiging',
		stepInvite: 'Nodig je huisgenoten uit',
		stepFirstExpense: 'Voer de eerste uitgave in',
		button: 'Huis instellen',
		footer: 'Je ontvangt deze e-mail omdat je een ManaWG-account hebt aangemaakt.',
	},
	invitation: {
		subject: '{inviter} nodigt je uit voor {wgName}',
		title: '{inviter} nodigt je uit voor {wgName}.',
		eyebrow: 'Uitnodiging',
		preheader: '{count, plural, one {Eén persoon is al lid.} other {# personen zijn al lid.}}',
		captionOne: '{name} is al lid.',
		captionMany: '{names} zijn al lid.',
		captionMore:
			'{count, plural, one {{names} en nog # persoon zijn al lid.} other {{names} en nog # anderen zijn al lid.}}',
		button: 'Uitnodiging accepteren',
		footer:
			'De link is {days, plural, one {# dag} other {# dagen}} geldig. {inviter} heeft je adres ingevoerd. Na deze e-mail bewaren we het niet.',
	},
	reminder: {
		subject: '{amount} aan {creditor}, staat nog open',
		title: 'Nog open aan {creditor}.',
		amountLabel: 'Openstaand bedrag',
		age: '{days, plural, =0 {Staat open sinds vandaag.} one {Staat al een dag open.} other {Staat al # dagen open.}}',
		netted:
			'De nieuwste posten. Betalingen en uitgaven in de andere richting zijn al met het bedrag hierboven verrekend.',
		oneClick: 'Heb je betaald, voer de betaling dan in de app in. {creditor} ziet dat daar meteen.',
		button: 'Uitgaven openen',
		footer:
			'Herinneringen komen hooguit eens in de twee dagen van dezelfde persoon, en alleen als je ze hebt aangezet.',
	},
	secondMember: {
		subject: '{name} woont nu ook in {wgName}',
		preheader: 'Vanaf nu zijn jullie met z’n tweeën.',
		title: '{name} woont nu ook in {wgName}.',
		body: 'Vanaf nu kunnen jullie samen uitgaven, schoonmaakrooster en boodschappen bijhouden.',
		button: 'Huis openen',
		footer: 'Deze e-mail komt maar één keer, als er in je huis een tweede persoon bij komt.',
	},
	soloInvite: {
		subject: 'Nog alleen in {wgName}',
		preheader: 'Eén link en je huisgenoten doen mee.',
		eyebrow: 'Uitnodigen',
		title: 'Je bent nog alleen in {wgName}.',
		body: 'Deel de uitnodigingslink uit de app via WhatsApp, Signal of e-mail, dan voert iedereen de eigen uitgaven in.',
		button: 'Huisgenoten uitnodigen',
		footer: 'Deze e-mail komt maar één keer, een dag nadat je het huis hebt aangemaakt.',
	},
	soloInviteFollowUp: {
		subject: '{wgName} wacht nog op je huisgenoten',
		preheader: 'Eén tik opent WhatsApp met de uitnodiging klaar.',
		title: 'Je bent nog steeds alleen in {wgName}.',
		body: 'ManaWG werkt alleen met je huisgenoten: voor uitgaven en het schoonmaakrooster zijn er minstens twee nodig. De knop opent WhatsApp met een kant-en-klaar bericht en je uitnodigingslink.',
		link: 'Liever Signal of e-mail? Stuur deze link: {url}',
		button: 'Uitnodigen via WhatsApp',
		openFlat: 'Je huis openen',
		footer: 'Dit is de tweede en laatste herinnering over dit huis.',
	},
	accountDeleted: {
		subject: 'Je account is verwijderd',
		preheader: 'Je inloggegevens zijn verwijderd.',
		title: 'Je account is verwijderd.',
		removed:
			'Je inloggegevens en je push- en agenda-abonnementen zijn verwijderd. Je naam blijft bij eerdere invoer in jullie huis staan, zodat de bedragen voor de anderen blijven kloppen.',
		thanks: 'Bedankt voor de tijd samen. Je kunt altijd een nieuw account aanmaken.',
		footer: 'Dit is de laatste e-mail die je van ons krijgt.',
	},
	moveOut: {
		subject: 'Je verhuizing uit {wgName}',
		preheaderOpen: 'Je openstaande saldi bij vertrek.',
		preheaderSettled: 'Alles vereffend.',
		title: 'Je bent verhuisd uit {wgName}.',
		intro:
			'Hier is je laatste overzicht van {wgName}. Je invoer blijft in het huis staan, zodat de bedragen voor de anderen blijven kloppen.',
		settled: 'Je hebt geen openstaande saldi. Alles is vereffend.',
		row: '{direction, select, owes {Aan {name}} other {Van {name}}}',
		settleUp:
			'Vereffen rechtstreeks met je huisgenoten. Een beheerder van het huis kan je toegang zo nodig weer activeren.',
		footer: 'Deze e-mail komt maar één keer, als je uit een huis verhuist.',
	},
	statement: {
		subject: 'Het overzicht van {month} staat klaar',
		title: 'Het overzicht van {month} staat klaar.',
		preheader:
			'{people, plural, one {# persoon} other {# personen}}, {expenses, plural, one {# uitgave} other {# uitgaven}}, {status, select, settled {alles vereffend} owed {je krijgt {amount}} multiple {openstaande bedragen in meerdere valuta} other {je moet {amount} betalen}}.',
		segmentSettled: 'Alles vereffend',
		segmentOwed: 'Je krijgt',
		segmentOwes: 'Je moet betalen',
		openAsOf: 'Openstaand per {date}',
		total: 'Totaal',
		expenses: 'Uitgaven',
		share: 'Jouw deel',
		transferFrom: 'van {name}',
		transferTo: 'aan {name}',
		viewStatement: 'Overzicht bekijken',
		attached: 'Het overzicht zit als pdf in de bijlage.',
		cadence: 'Eén keer per maand, op de 1e.',
	},
} satisfies Catalog<typeof de>;
