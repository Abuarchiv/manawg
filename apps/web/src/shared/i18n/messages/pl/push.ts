import type { Catalog } from '../catalog';
import type de from '../de/push';

export default {
	fallback: {
		wgName: 'Twoje mieszkanie',
		someone: 'Ktoś',
		expense: 'wydatek',
		fixedCostTemplate: 'Szablon stałej opłaty',
		creditor: 'ktoś',
		task: 'Zadanie',
		shoppingItem: 'coś',
		event: 'Wydarzenie',
		supply: 'Rzecz z zapasów',
		post: 'Wpis',
		newMessage: 'Nowa wiadomość',
		newReply: 'Nowa odpowiedź',
		newMention: 'Nowa wzmianka',
		soon: 'wkrótce',
	},
	eventTime: {
		allDay: '{date} (cały dzień)',
	},
	test: {
		title: 'Test ManaWG',
		body: '{wgName}: powiadomienia działają.',
	},
	choreReminder: {
		title: 'Przypomnienie',
		sinceDay: '{actorName} przypomina ci: {title} czeka. Termin: {day}.',
		sinceDate: '{actorName} przypomina ci: {title} czeka. Termin: {date}.',
	},
	expenseCreated: {
		title: 'Nowy wydatek',
		body: '{wgName}: {actorName} dodaje: {title}, {amount}.',
	},
	expenseUpdated: {
		title: 'Zmieniony wydatek',
		share: '{actorName} zmienia: {title}. Twoja część: {from} → {to}',
		same: '{actorName} zmienia: {title}. Twoja część to nadal {amount}.',
	},
	expenseDeleted: {
		title: 'Usunięty wydatek',
		debtor: '{actorName} usuwa: {title}. Masz do zapłaty o {amount} mniej.',
		payer: '{actorName} usuwa: {title}. Należy ci się o {amount} mniej.',
	},
	recurringCharged: {
		title: 'Wydatek ze stałej opłaty',
		body: 'Dodano ze stałych opłat: {description} {amount}',
	},
	expenseReminder: {
		title: 'Przypomnienie',
		body: '{amount} dla: {creditor}, nadal do zapłaty.',
		bodyAged:
			'{amount} dla: {creditor}, do zapłaty od {days, plural, one {jednego dnia} few {{days, number, ::group-off} dni} many {{days, number, ::group-off} dni} other {{days, number, ::group-off} dnia}}.',
	},
	debtSettled: {
		title: 'Zapisano rozliczenie',
		received: '{actorName} potwierdza otrzymanie {amount} od ciebie.',
		paid: '{actorName} oddaje ci {amount}. Jeśli to się nie zgadza, otwórz wydatek i oznacz udział ponownie jako otwarty.',
		paidCash:
			'{actorName} oddaje ci {amount}. Jeśli to się nie zgadza, cofnij płatność w sekcji Finanse > Płatności gotówką.',
	},
	paymentVoided: {
		title: 'Cofnięta płatność gotówką',
		body: '{actorName} cofa płatność gotówką na kwotę {amount}. Kwota znów jest do zapłaty.',
	},
	importCompleted: {
		title: 'Import zakończony',
		body: '{wgName}: {actorName} importuje {inserted, plural, one {{inserted, number, ::group-off} wydatek} few {{inserted, number, ::group-off} wydatki} many {{inserted, number, ::group-off} wydatków} other {{inserted, number, ::group-off} wydatku}}.',
	},
	announcementPosted: {
		title: 'Nowy wpis na tablicy',
		body: '{wgName}, {actorName}: {title}',
	},
	announcementCommented: {
		title: 'Nowa odpowiedź',
		body: '{actorName} odpowiada na tablicy: {title}',
	},
	announcementResolved: {
		title: 'Załatwiona sprawa z tablicy',
		body: '{actorName} oznacza wpis jako załatwiony: {title}',
	},
	memberJoined: {
		title: 'Nowa osoba w mieszkaniu',
		body: '{wgName}: {actorName} dołącza do mieszkania.',
	},
	choreDue: {
		title: 'Grafik sprzątania',
		today: '{wgName}: termin zadania {title} mija dzisiaj.',
		tomorrow: '{wgName}: termin zadania {title} mija jutro.',
		onDate: '{wgName}: termin zadania {title} to {date}.',
		overdue:
			'{wgName}: zadanie {title} czeka już {days, plural, one {{days, number, ::group-off} dzień} few {{days, number, ::group-off} dni} many {{days, number, ::group-off} dni} other {{days, number, ::group-off} dnia}}.',
		unassigned: 'Nikt nie jest przydzielony.',
		many: 'Czekają na ciebie: {titles}',
		manyOpen: '{wgName}, do zrobienia: {titles}.',
	},
	shoppingAdded: {
		title: 'Lista zakupów',
		body: '{wgName}: {actorName} dodaje do listy zakupów: {title}.',
		bodyMany:
			'{actorName} dodaje do listy zakupów {count, plural, one {1 rzecz} few {{count, number, ::group-off} rzeczy} many {{count, number, ::group-off} rzeczy} other {{count, number, ::group-off} rzeczy}}.',
	},
	shoppingTrip: {
		title: 'Lista zakupów',
		body: '{actorName} idzie na zakupy. Na liście: {count, plural, one {1 rzecz} few {{count, number, ::group-off} rzeczy} many {{count, number, ::group-off} rzeczy} other {{count, number, ::group-off} rzeczy}}. Czegoś brakuje?',
	},
	eventCreated: {
		title: 'Nowe wydarzenie',
		body: '{wgName}: {actorName} dodaje wydarzenie „{title}” ({when}).',
	},
	eventMoved: {
		title: 'Przeniesione wydarzenie',
		series: '{wgName}: {actorName} przenosi wydarzenie cykliczne „{title}”.',
		single: '{wgName}: {actorName} przenosi „{title}”. Nowy termin: {when}.',
	},
	eventCancelled: {
		title: 'Odwołane wydarzenie',
		series: '{wgName}: {actorName} odwołuje wydarzenie cykliczne „{title}”.',
		single: '{wgName}: {actorName} odwołuje „{title}” ({when}).',
	},
	eventUpcoming: {
		title: 'Wydarzenie jutro',
		allDay: 'Jutro, {wgName}: „{title}” ({when}).',
		timed: 'Jutro, {wgName}: „{title}”, {when}.',
	},
	eventToday: {
		title: 'Wydarzenie dzisiaj',
		allDay: 'Dzisiaj, {wgName}: „{title}” trwa cały dzień.',
		ongoing: 'Dzisiaj, {wgName}: „{title}” nadal trwa.',
		timed: 'Dzisiaj, {wgName}: „{title}”, {when}.',
	},
	lowStock: {
		title: 'Kończą się zapasy',
		body: '{wgName}, kończy się: {itemName}.',
		bodyDetail: '{wgName}, kończy się: {itemName} ({quantity} z {threshold}).',
	},
	chatMessage: {
		title: 'Czat: {wgName}',
		body: '{sender}: {preview}',
	},
	chatMention: {
		title: '{sender}: wzmianka o tobie',
		body: '{sender} wspomina o tobie: {preview}',
	},
} satisfies Catalog<typeof de>;
