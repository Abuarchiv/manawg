import type { Catalog } from '../catalog';
import type de from '../de/server-pages';

export default {
	unsubscribe: {
		statement: {
			title: 'Afmelden voor het maandoverzicht',
			question: 'Afmelden voor het maandoverzicht?',
			explain:
				'Je krijgt het overzicht aan het begin van de maand dan niet meer per e-mail. In de app blijft het beschikbaar.',
			done: 'Je krijgt het maandoverzicht niet meer per e-mail. Je kunt het in de app onder Instellingen weer aanzetten.',
		},
		reminders: {
			title: 'Afmelden voor herinneringen',
			question: 'Afmelden voor herinneringen aan openstaande bedragen?',
			explain:
				'Huisgenoten kunnen je dan niet meer per e-mail of push aan openstaande bedragen herinneren. Je saldi blijven zichtbaar in de app.',
			done: 'Je krijgt geen herinneringen meer. Je kunt ze in de app onder Instellingen weer aanzetten.',
		},
		onboarding: {
			title: 'Afmelden voor tips bij het instellen',
			question: 'Afmelden voor tips over het instellen van jullie huis?',
			explain:
				'Je krijgt dan geen e-mail meer die je eraan herinnert je huisgenoten uit te nodigen of je vertelt dat de eerste huisgenoot erbij is komen wonen. In de app verandert niets.',
			done: 'Je krijgt geen tips bij het instellen meer per e-mail.',
		},
		submit: 'Afmelden',
		hint: 'Je kunt het altijd weer aanzetten onder Instellingen.',
		doneTitle: 'Afgemeld',
		doneHeading: 'Afgemeld.',
		invalidTitle: 'Ongeldige link',
		invalidBody:
			'Deze link is ongeldig of verlopen. Wijzig de instelling in de app onder Instellingen.',
	},
} satisfies Catalog<typeof de>;
