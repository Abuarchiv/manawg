import type { Catalog } from '../catalog';
import type de from '../de/expenses-recurring';

export default {
	page: {
		title: 'Stałe opłaty',
		counter: 'Aktywne: {active, number}, łącznie: {total, number}',
		perMonth: 'Miesięcznie',
		add: 'Dodaj stałą opłatę',
		skeletonLabel: 'Wczytywanie stałych opłat',
		loadError: {
			lead: 'Nie udało się wczytać stałych opłat',
			retry: 'Wczytaj ponownie',
		},
		boundary: {
			title: 'Stałe opłaty chwilowo się nie wczytują',
		},
	},
	deleteDialog: {
		title: 'Usunąć stałą opłatę?',
		description: '„{description}” zostanie usunięte. Zapisane już wydatki pozostaną.',
		cancel: 'Anuluj',
		confirm: 'Usuń',
	},
	notice: {
		created: 'Dodano: {name}',
		updated: 'Zapisano: {name}',
		resumed: 'Wznowiono: {name}',
		paused: 'Wstrzymano: {name}',
		undo: 'Cofnij',
		deleted: 'Usunięto: {name}',
		resumeFailed: 'Nie udało się wznowić: {name}',
		pauseFailed: 'Nie udało się wstrzymać: {name}',
		deleteFailed: 'Nie udało się usunąć: {name}',
		keyUnavailable: 'Nie udało się bezpiecznie zapisać szablonu stałej opłaty. Spróbuj ponownie.',
	},
	list: {
		next: 'Najbliższe płatności',
		paused: 'Wstrzymane',
		prorated: 'Rzadsze koszty są liczone powyżej jako ich część przypadająca na miesiąc.',
		monthlyPart:
			'{name} liczy się jako {amount} miesięcznie.{involved, select, yes { Twój udział w tej kwocie: {own}.} other {}}',
		emptyTitle: 'Nie ma jeszcze stałych opłat',
		emptyHint: 'Dodaj to, co płacicie co miesiąc. ManaWG zapisze to jako wydatek w dniu płatności.',
		suggestions: 'Propozycje',
		suggestion: {
			rent: 'Czynsz',
			electricity: 'Prąd',
			internet: 'Internet',
			streaming: 'Netflix',
		},
	},
	missing: {
		row: '{what} – podział bez: {names}',
		several:
			'{count, plural, one {# stała opłata} few {# stałe opłaty} many {# stałych opłat} other {# stałej opłaty}}',
		rowDetail: 'Zobacz udziały',
		title: 'Dodaj do podziału',
		hint: 'Obowiązuje od następnej płatności. Zapisane wydatki się nie zmieniają.',
		each: 'Na osobę {after} zamiast\u00a0{before}',
		person: '{name}: {after} zamiast\u00a0{before}',
		newPerson: '{name}: {after}',
		range: 'od {low} do\u00a0{high}',
		custom: 'Tu są własne kwoty. Zmień je ręcznie.',
		edit: 'Otwórz',
		add: '{count, plural, one {Dodaj: {name}} few {Dodaj wszystkich} many {Dodaj wszystkich} other {Dodaj wszystkich}}',
		leave: 'Zostaw tak',
		added: '{names} {count, plural, one {jest} few {są} many {są} other {są}} już w podziale',
		you: 'Nie ma cię jeszcze w podziale. Dodać cię może: {names}.',
	},
	found: {
		row: 'Dodać „{name}” jako stałą opłatę?',
		detail: '{amount}, zapisano {count, number} razy w miesięcznych odstępach',
		dismiss: 'Ukryj propozycję: {name}',
	},
	row: {
		openDetails: 'Otwórz szczegóły:',
		unknownPayer: 'nieznana osoba',
		next: '{payer, select, you {{day}, płacisz ty} other {{day}, płaci {name}}}',
		status: {
			pausedMovedOut: 'Wstrzymane, ktoś się wyprowadził',
			paused: 'Wstrzymane',
			notBooked: 'Nie jest dodawane',
			overdue: '{payer}, zaległe od {date}',
		},
		you: 'Ty',
		interval:
			'{months, plural, =1 {co miesiąc} =12 {co rok} one {co # miesiąc} few {co # miesiące} many {co # miesięcy} other {co # miesiąca}}',
		ownShare: 'Twój udział {amount}',
		withoutYou: 'Bez ciebie',
		movedOutWillPause: 'Stałe opłaty, które zostaną wstrzymane: {titles}',
		movedOutPaused:
			'Wstrzymane, bo wyprowadziła się osoba, która ma w tym udział. Popraw udziały i wznów opłatę.',
		movedOutBlocked:
			'Opłata nie jest dodawana, bo wyprowadziła się osoba, która ma w niej udział. Popraw udziały lub ją wstrzymaj.',
		resume: 'Wznów',
		pause: 'Wstrzymaj',
		editLabel: 'Edytuj: {description}',
		notAllowed:
			'Tę stałą opłatę może zmienić, wstrzymać lub usunąć tylko osoba, która ją utworzyła, lub admin mieszkania.',
	},
	detail: {
		nextBooking: 'Następna płatność',
		perMonth: 'Miesięcznie',
		edit: 'Edytuj',
		more: 'Więcej działań: {description}',
	},
	modal: {
		createTitle: 'Nowa stała opłata',
		editTitle: 'Edytuj stałą opłatę',
		discardTitle: 'Odrzucić zmiany?',
		discardBody:
			'Niezapisane zmiany w tej stałej opłacie przepadną po zamknięciu. Nic nie zostanie zapisane.',
		keepEditing: 'Edytuj dalej',
		discard: 'Odrzuć',
	},
	form: {
		description: 'Opis',
		descriptionPlaceholder: {
			groceries: 'np. Skrzynka warzyw',
			household: 'np. Sprzątanie',
			housing: 'np. Czynsz',
			leisure: 'np. Netflix',
			transport: 'np. Carsharing',
			other: 'np. Ubezpieczenie',
		},
		amount: 'Kwota płatności',
		paidBy: 'Płaci',
		you: 'Ty',
		interval: 'Powtarzanie',
		every:
			'{months, plural, =1 {Co miesiąc} =12 {Co rok} one {Co # miesiąc} few {Co # miesiące} many {Co # miesięcy} other {Co # miesiąca}}',
		firstDue: 'Pierwszy termin',
		dueEmpty: 'Wybierz dzień',
		nextDue: 'Następny termin',
		missedBookings:
			'Ten dzień już minął. {count, plural, one {Dodana zostanie # zaległa płatność} few {Dodane zostaną # zaległe płatności} many {Dodanych zostanie # zaległych płatności} other {Dodane zostanie # zaległej płatności}}, a mieszkanie dostanie wiadomość.',
		create: 'Dodaj stałą opłatę',
		save: 'Zapisz',
		error: {
			description: 'Wpisz krótki opis.',
			dueMissing: 'Brakuje terminu płatności.',
			dueOutOfRange: 'Wybierz datę najwyżej rok wstecz i najwyżej dziesięć lat naprzód.',
			amountPositive: 'Wpisz kwotę większą niż {zero}, np. {example}.',
			amountDecimals:
				'{digits, plural, =0 {Wpisz kwotę bez miejsc po przecinku.} one {Najwyżej # miejsce po przecinku.} few {Najwyżej # miejsca po przecinku.} many {Najwyżej # miejsc po przecinku.} other {Najwyżej # miejsca po przecinku.}}',
			amountMax: 'Kwota może wynosić najwyżej {max}.',
			noMembers: 'Brak osób w mieszkaniu.',
			invalidShare:
				'Co najmniej jeden udział jest nieprawidłowy. Wpisz poprawną kwotę lub zostaw pole puste.',
			invalidWeight: 'Wpisz liczbę całkowitą od 1 do 9 dla co najmniej jednej osoby.',
			splitsEmpty: 'Podział jest pusty. Wpisz co najmniej jedną kwotę.',
		},
	},
	split: {
		legend: 'Podział',
		open: 'Zmień podział',
		equalSummary: '{count, plural, one {# osoba} few {# osoby} many {# osób} other {# osoby}}',
		modeLabel: 'Podział tej stałej opłaty',
		equal: 'Po równo',
		manual: 'Ręcznie',
		shares: 'Udziały',
		weightHint: 'Każdej osobie nadaj wagę od 1 do 9. Puste pole oznacza brak udziału.',
		sumHintNoTotal: 'Udziały muszą razem dawać całą kwotę.',
		sumHint:
			'Rozdzielono {sum} z {total}, {state, select, match {zgadza się} short {brakuje {amount}} other {{amount} za dużo}}',
	},
	errors: {
		saveCreated: 'Nie udało się dodać stałej opłaty',
		saveUpdated: 'Nie udało się zaktualizować stałej opłaty',
		action: 'Nie udało się zapisać zmiany',
		delete: 'Nie udało się usunąć stałej opłaty',
		actionFallback: '{subject}. Spróbuj ponownie za chwilę.',
		notOwner: 'Może to zrobić tylko osoba, która utworzyła tę stałą opłatę, lub admin mieszkania.',
		gone: 'Ta stała opłata już nie istnieje. Wczytaj listę ponownie.',
		currencyFixed: 'Waluty stałej opłaty nie można zmienić. Usuń ją i utwórz nową.',
		invalidRequest: 'Żądanie było nieprawidłowe.',
		memberNotInWg: 'Co najmniej jedna osoba nie należy już do tego mieszkania.',
		paidByMustIncludeCaller:
			'Aby zmienić kwotę, osobę płacącą lub udziały, trzeba być osobą płacącą albo mieć udział większy niż zero.',
		changedSave:
			'Ta stała opłata została w międzyczasie zapisana jako wydatek lub zmieniona. Lista jest wczytana na nowo. Edytuj ją jeszcze raz.',
		changedAction:
			'Ta stała opłata została przed chwilą zapisana jako wydatek lub zmieniona. Lista jest wczytana na nowo. Spróbuj ponownie.',
		amountInvalid: 'Sprawdź kwotę.',
		descriptionInvalid: 'Wpisz opis.',
		intervalInvalid: 'Wybierz prawidłowy cykl.',
		dueDateInvalid: 'Sprawdź następny termin płatności.',
		splitsMismatch: 'Kwoty się nie zgadzają: udziały muszą dokładnie dawać sumę.',
		idInvalid: 'Nie udało się zidentyfikować wpisu.',
		deleteFailed: 'Wczytaj listę ponownie i sprawdź, czy wpis nadal istnieje.',
	},
} satisfies Catalog<typeof de>;
