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
			amountPositive: 'Wpisz kwotę większą niż 0\u00a0€, na przykład 12,50.',
			amountDecimals: 'Najwyżej dwa miejsca po przecinku.',
			amountMax: 'Kwota może wynosić najwyżej 1\u00a0000\u00a0000\u00a0€.',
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
		sharePlaceholder: '0,00',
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
		euroOnly: 'Stałe opłaty są na razie obsługiwane tylko w euro.',
		invalidRequest: 'Żądanie było nieprawidłowe.',
		memberNotInWg: 'Co najmniej jedna osoba nie należy już do tego mieszkania.',
		paidByMustIncludeCaller:
			'Aby zmienić kwotę, osobę płacącą lub udziały, trzeba być osobą płacącą albo mieć udział większy niż 0 €.',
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
