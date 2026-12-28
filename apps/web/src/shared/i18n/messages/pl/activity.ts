import type { Catalog } from '../catalog';
import type de from '../de/activity';

export default {
	reminder: {
		choreStuck:
			'Termin minął {days, plural, one {# dzień} few {# dni} many {# dni} other {# dnia}} temu',
		choreDetail: 'Przydzielone: {assignee}',
		nobody: 'nikt',
		announcementOpen:
			'Tablica, od {days, plural, one {# dnia} few {# dni} many {# dni} other {# dnia}}',
		shoppingOpen:
			'Lista zakupów, od {days, plural, one {# dnia} few {# dni} many {# dni} other {# dnia}}',
		shoppingDetail: 'Czy to jeszcze potrzebne?',
	},
	error: {
		title: 'Aktywność chwilowo się nie wczytuje',
		lead: 'Nie udało się wczytać aktywności',
	},
	feed: {
		emptyTitle: 'Nic się jeszcze nie wydarzyło',
		emptyDescription:
			'Tutaj pojawia się to, co dzieje się w mieszkaniu: wydatki, zakupy, grafik sprzątania.',
		history: 'Aktywność',
		you: 'Ty',
		paid: '{self, select, yes {płacisz} other {płaci}} za: {title}.',
		posted: '{self, select, yes {piszesz} other {pisze}} na tablicy.',
		times: '{count, plural, one {# raz} few {# razy} many {# razy} other {# raza}}',
		place: {
			pinboard: 'na tablicy',
			chores: 'w grafiku sprzątania',
			absences: 'w nieobecnościach',
			shopping: 'na liście zakupów',
			supplies: 'w zapasach',
			calendar: 'w kalendarzu',
			expenses: 'w wydatkach',
			recurring: 'w stałych opłatach',
		},
		post: '{kind, select, none {Wpis} other {{kind}}} na tablicy',
		steps: 'Zmiany',
		step: {
			created: 'Dodano',
			edited: 'Edytowano',
			deleted: 'Usunięto',
			posted: 'Napisano',
			resolved: 'Oznaczono jako załatwione',
			reopened: 'Otwarto ponownie',
			answered: 'Odpowiedziano',
			answerEdited: 'Edytowano odpowiedź',
			answerDeleted: 'Usunięto odpowiedź',
			added: 'Dodano do listy',
			bought: 'Kupiono',
			relisted: 'Znów na liście',
			done: 'Zrobione',
			undone: 'Jednak niezrobione',
			skipped: 'Pominięto kolejkę',
			paid: 'Dodano',
			repriced: '{from, select, none {Zmieniono kwotę na {amount}} other {Z {from} na {amount}}}',
			settled: 'Udział opłacony',
			unsettled: 'Udział znów do zapłaty',
			paused: 'Wstrzymano',
			resumed: 'Wznowiono',
			used: '{amount, select, none {Zużyto część} other {Zużyto: {amount}}}',
		},
		label: {
			done: 'Zrobione',
			paid: 'Zapłacone',
			bought: 'Kupione',
			added: 'Dodano do listy zakupów',
			fixedCosts: 'Dodano do stałych opłat',
			charged: 'Dodano automatycznie ze stałych opłat',
			supplies: 'Dodano do zapasów',
			chores: 'Dodano do grafiku sprzątania',
		},
		many: {
			bought:
				'{self, select, yes {kupujesz} other {kupuje}} {count, plural, one {# rzecz} few {# rzeczy} many {# rzeczy} other {# rzeczy}}.',
			added:
				'{self, select, yes {dodajesz} other {dodaje}} {count, plural, one {# rzecz} few {# rzeczy} many {# rzeczy} other {# rzeczy}} do listy zakupów.',
			fixedCosts:
				'{self, select, yes {dodajesz} other {dodaje}} {count, plural, one {# stałą opłatę} few {# stałe opłaty} many {# stałych opłat} other {# stałej opłaty}}.',
			supplies:
				'{self, select, yes {dodajesz} other {dodaje}} {count, plural, one {# rzecz} few {# rzeczy} many {# rzeczy} other {# rzeczy}} do zapasów.',
			chores:
				'{self, select, yes {dodajesz} other {dodaje}} {count, plural, one {# zadanie} few {# zadania} many {# zadań} other {# zadania}} do grafiku sprzątania.',
		},
		by: '{self, select, yes {Ty} other {{name}}}',
		paidBy: '{self, select, yes {Płacisz ty} other {Płaci {name}}}',
		answered:
			'{self, select, yes {odpowiadasz} other {odpowiada}} na {whose, select, yours {twój wpis} own {własny wpis} none {wpis} other {wpis od: {name}}}.',
		answers:
			'{count, plural, one {# odpowiedź} few {# odpowiedzi} many {# odpowiedzi} other {# odpowiedzi}}',
		answer: 'Odpowiedz',
		fixedCost:
			'{change, select, edited {{self, select, yes {zmieniasz} other {zmienia}} stałą opłatę: {title}} deleted {{self, select, yes {usuwasz} other {usuwa}} stałą opłatę: {title}} other {{self, select, yes {dodajesz} other {dodaje}} stałą opłatę: {title}}}.',
		fixedCostCharged: '{title}: dodano automatycznie ze stałych opłat.',
	},
	page: {
		heading: 'Aktywność',
		reload: 'Wczytaj aktywność ponownie',
		searchPlaceholder: 'Szukaj',
		searchLabel: 'Szukaj w aktywności',
		scope: 'Co',
		areas: {
			chores: 'Grafik sprzątania',
			shopping: 'Zakupy',
			supplies: 'Zapasy',
			expenses: 'Wydatki',
			recurring: 'Stałe opłaty',
			pinboard: 'Tablica',
			calendar: 'Kalendarz',
			absences: 'Nieobecności',
			flat: 'Mieszkanie i członkowie',
		},
		who: 'Kto',
		filter: 'Filtruj',
		removeFilter: 'Usuń filtr: {name}',
		showResults:
			'{count, plural, =0 {Brak wpisów} one {Pokaż # wpis} few {Pokaż # wpisy} many {Pokaż # wpisów} other {Pokaż # wpisu}}',
		visibleCount:
			'{count, plural, =0 {Brak wpisów} one {# wpis} few {# wpisy} many {# wpisów} other {# wpisu}}',
		today: 'Dzisiaj',
		yesterday: 'Wczoraj',
		noMatch: 'Nic nie znaleziono',
		reset: 'Wyczyść',
		resetFilters: 'Wyczyść filtry',
		filteredWithin: 'Przeszukano wszystko od: {date}',
		start: 'Tu zaczyna się wasza historia.',
		loadOlder: 'Wczytaj starsze wpisy',
		olderFailed: 'Nie udało się wczytać starszych wpisów.',
		retry: 'Spróbuj ponownie',
		loadingLabel: 'Wczytywanie aktywności',
		notLoaded: 'Nie wczytano aktywności. Spróbuj ponownie.',
	},
} satisfies Catalog<typeof de>;
