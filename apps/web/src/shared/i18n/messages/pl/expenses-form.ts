import type { Catalog } from '../catalog';
import type de from '../de/expenses-form';

export default {
	title: {
		editTemplate: 'Edytuj stałą opłatę',
		editQueuedTemplate: 'Edytuj oczekującą stałą opłatę',
		editQueuedExpense: 'Edytuj oczekujący wydatek',
		edit: 'Edytuj wydatek',
		add: 'Nowy wydatek',
	},
	submit: {
		saveTemplate: 'Zapisz stałą opłatę',
		saveTemplateAria: 'Zapisz stałą opłatę',
		saveAsExpense: 'Zapisz jako wydatek',
		save: 'Zapisz wydatek',
		saveAria: 'Zapisz wydatek',
	},
	fields: {
		description: 'Opis',
		descriptionPlaceholder: 'np. Zakupy',
		amount: 'Kwota',
		category: 'Kategoria',
		date: 'Data',
		paidBy: 'Płaci',
		yourShare: 'Twój udział',
		dateMissing: 'Wybierz datę',
		you: 'Ty',
		payerYou: '{name} (ty)',
		payerLocked: 'Nie można tego później zmienić.',
	},
	actions: {
		loadServer: 'Wczytaj wersję z serwera',
		keepDraft: 'Zachowaj mój szkic',
	},
	draft: {
		replaceTitle: 'Odrzucić szkic?',
		replaceBody: 'Niezapisane dane zastąpi „{description}”. Zapisane już wydatki pozostaną.',
		replaceKeep: 'Zachowaj szkic',
		replaceDiscard: 'Odrzuć szkic',
		closeTitle: 'Zachować wpisane dane?',
		closeBody: 'Możesz dokończyć później.',
		closeContinue: 'Wróć do wydatku',
		closeDiscard: 'Odrzuć',
		closeKeep: 'Zachowaj na później',
		existingKept: 'Twój dotychczasowy szkic zostaje.',
		replaceWith: 'Odrzuć szkic i użyj „{description}”',
		kept: 'Szkic, jeszcze niezapisany',
		clear: 'Wyczyść',
		notSynced: 'Jeszcze niezsynchronizowane. Zmiana zostanie wysłana, gdy będziesz online.',
	},
	split: {
		alone:
			'Na razie jesteś tu bez współlokatorów. Wydatek liczy się tylko dla ciebie, możesz go później zmienić.',
		toggleAria: 'Podział',
		equal: 'Po równo',
		equalAria: 'Podział: po równo',
		manual: 'Ręcznie',
		manualAria: 'Podział: ręcznie',
		shares: 'Udziały',
		sharesAria: 'Podział: według udziałów',
		weightAria: '{self, select, yes {Ty, twoja waga} other {Waga: {name}}}, od 1 do 9',
		weightHint: 'Każdej osobie nadaj wagę od 1 do 9. Puste pole oznacza brak udziału.',
		lockedHint:
			'Udziały osób po wyprowadzce się nie zmieniają. Resztę dzielą między siebie pozostali.',
		movedOut: '(po wyprowadzce)',
		shareAria:
			'{self, select, yes {Ty, twój udział} other {Udział: {name}}} w {currency, select, EUR {euro} other {{currency}}}',
		shareAriaMovedOut:
			'Udział: {name} w {currency, select, EUR {euro} other {{currency}}}, po wyprowadzce. Udział się nie zmienia.',
		zeroHint: 'Zostaw puste lub wpisz {zero}, jeśli nie ma udziału.',
		settledShareLocked:
			'Udział ({name}) w kwocie {previous} jest już zapłacony{removed, select, yes {} other {, a po zmianie wynosiłby {next}}}. Najpierw usuń w wydatku zaznaczenie przy tej osobie: {name}.',
		participantsAria: 'Osoby z udziałem',
		distribute: 'Podziel resztę',
	},
	extras: {
		addReceipt: 'Dodaj',
		attached: 'Załączono',
		receipt: 'Paragon',
		repeat: 'Powtarzaj',
		never: 'Nigdy',
		repeatHint: 'Doda się ponownie {date} i będzie widoczne w Stałych opłatach.',
		readReceipt: 'Odczytaj kwotę z paragonu',
		readingReceipt: 'Odczytywanie paragonu…',
		receiptFound: 'Rozpoznano: {details}',
		receiptApply: 'Użyj',
		receiptNothing: 'Nie znaleziono kwoty na paragonie.',
		receiptMatches: 'Kwota już się zgadza.',
	},
	duplicate: {
		hint: 'Już dodane? {day}, płaci {name}: „{title}”',
	},
	blocked: {
		settledShare: 'Udział ({name}) jest już zapłacony.',
		amount: 'Kwota jest jeszcze niepoprawna.',
		open: 'Brakuje {amount}',
		tooMuch: 'O {amount} za dużo',
		ownShare: 'Bez twojego udziału może to dodać tylko {payer}.',
		uploading: 'Paragon jeszcze się przesyła.',
	},
	intervals: {
		monthly: 'co miesiąc',
		quarterly: 'co kwartał',
		halfYearly: 'co pół roku',
		yearly: 'co rok',
		everyMonths:
			'{count, plural, one {co # miesiąc} few {co # miesiące} many {co # miesięcy} other {co # miesiąca}}',
	},
	validation: {
		description: 'Wpisz krótki opis.',
		date: 'Wybierz datę, która nie jest z przyszłości.',
		amountDecimals:
			'{digits, plural, =0 {Wpisz kwotę bez miejsc po przecinku.} one {Najwyżej # miejsce po przecinku.} few {Najwyżej # miejsca po przecinku.} many {Najwyżej # miejsc po przecinku.} other {Najwyżej # miejsca po przecinku.}}',
		amountTooLarge: 'Kwota może wynosić najwyżej {max}.',
		amountInvalid: 'Wpisz kwotę większą niż {zero}, np. {example}.',
	},
	notices: {
		receiptUploadFailed: 'Nie udało się przesłać paragonu. Spróbuj ponownie lub go usuń.',
		draftBroken:
			'Tego szkicu nie da się już powiązać z wydatkiem. Otwórz ponownie pierwotny wydatek lub odrzuć szkic.',
		draftBrokenKept:
			'Tego szkicu nie da się już powiązać z wydatkiem. Wpisane dane zostają; otwórz ponownie pierwotny wydatek lub odrzuć szkic.',
		reloadFailed: 'Nie udało się ponownie wczytać listy. Spróbuj za chwilę.',
		conflict:
			'Ten wydatek został w międzyczasie zmieniony. Wczytaj listę ponownie i zdecyduj, która wersja jest właściwa.',
		templateUnavailable:
			'Ta stała opłata jest teraz niedostępna. Odśwież stronę i spróbuj ponownie.',
		saved: 'Zapisano wydatek.',
		updated: 'Zaktualizowano wydatek.',
		savedLent:
			'{count, plural, one {Zapisano. Wyłożone za: {name}, kwota {amount}.} few {Zapisano. Wyłożone za {count} osoby: {amount}.} many {Zapisano. Wyłożone za {count} osób: {amount}.} other {Zapisano. Wyłożone za {count} osoby: {amount}.}}',
		savedOwe: 'Zapisano. Twój udział: {amount}.',
		savedOwn: 'Zapisano. Tylko dla ciebie, nie ma czego rozliczać.',
		noMoneyMoved: 'Płatności odbywają się poza aplikacją.',
		repeatSaved: 'Jest teraz także w Stałych opłatach.',
		repeatFailed:
			'Wydatek jest zapisany, ale nie ma go w Stałych opłatach. Dodaj go tam jeszcze raz.',
		keyUnavailableExpense: 'Nie udało się bezpiecznie wysłać wydatku. Spróbuj ponownie.',
		keyUnavailableRecurring:
			'Nie udało się bezpiecznie wysłać wydatku ze stałej opłaty. Spróbuj ponownie.',
		keyUnavailableTemplate: 'Nie udało się bezpiecznie zapisać stałej opłaty. Spróbuj ponownie.',
		recurringQueued:
			'Wydatek czeka w kolejce offline. Stała opłata zmieni się dopiero po powrocie do sieci.',
		recurringQueueBlocked:
			'Pamięć offline jest zablokowana. Nie udało się dodać wydatku ze stałej opłaty do kolejki, więc go wycofano.',
		recurringBooked: 'Zapisano wydatek ze stałej opłaty.',
		templateSavedOffline: 'Stała opłata czeka na połączenie.',
		templateGoneRemoved: 'Ta stała opłata już nie istnieje.',
		templateUpdated: 'Zaktualizowano stałą opłatę.',
		templateSaved: 'Zapisano stałą opłatę.',
		queueBlockedDraft: 'Pamięć offline jest zablokowana. Zostaw szkic otwarty i spróbuj później.',
		offlineDraftCleanupFailed:
			'Zapisano offline, ale nie udało się usunąć starego szkicu. Sprawdź kolejkę offline.',
		draftCleanupFailed: 'Zapisano, ale nie udało się usunąć starego szkicu offline.',
		queueEditAlreadySent: 'Wpis został już wysłany. Sprawdź listę.',
	},
	errors: {
		withPeriod: '{subject}.',
		invalidRequest: 'Żądanie było nieprawidłowe.',
		splitSumMismatch: 'Kwoty się nie zgadzają. Udziały muszą dokładnie dawać sumę.',
		paidByMustIncludeCaller:
			'Gdy dodajesz wydatek za kogoś innego, twój udział musi być większy niż zero.',
		notTemplateOwner:
			'Tę stałą opłatę może zmienić lub usunąć tylko osoba, która ją utworzyła, lub admin mieszkania.',
		recurringNotFound: 'Ta stała opłata już nie istnieje. Wczytaj wydatki ponownie.',
		editedExpenseDeleted:
			'Pierwotny wydatek został usunięty. Niezapisane zmiany zostają w szkicu; możesz je skopiować lub odrzucić szkic.',
		save: {
			subject: 'Nie udało się zapisać wydatku',
			amountInvalid: 'Kwota jest nieprawidłowa.',
			descriptionInvalid: 'Opis musi mieć długość od 1 do {max} znaków.',
			currencyInvalid: 'Waluta jest nieprawidłowa.',
			imageInvalid: 'Załącznik jest nieprawidłowy.',
			imageRemoved: 'Załącznik został usunięty. Prześlij go ponownie.',
			expectedUpdatedAtInvalid: 'Wczytaj listę ponownie i spróbuj jeszcze raz.',
			occurredAtInvalid: 'Sprawdź datę wydatku.',
			splitsDuplicateDebtor:
				'W podziale ta sama osoba występuje dwa razy. Każda osoba może być tylko raz.',
			notPayer: 'Ten wydatek może edytować tylko osoba płacąca.',
			hasSettledShares:
				'Jeden udział jest już zapłacony, więc kwota i podział się nie zmieniają; nadal możesz zmienić opis, datę i kategorię.',
			recurringPaused: 'Ta stała opłata jest wstrzymana. Wznów ją w Stałych opłatach.',
			recurringAdvanced:
				'Ta stała opłata jest już zapisana dla tego terminu. Wczytaj wydatki ponownie i sprawdź listę.',
			recurringChanged:
				'Ta stała opłata została w międzyczasie zmieniona. Lista jest wczytana na nowo: sprawdź kwotę i podział, a potem zapisz ją ponownie.',
			memberNotInWg: 'Co najmniej jedna osoba nie należy już do tego mieszkania.',
			insertFailed: 'Sprawdź listę wydatków i spróbuj ponownie.',
			splitInsertFailed:
				'Nie udało się w całości zapisać wydatku: wczytaj wydatki ponownie i sprawdź podział.',
			fetchFailed: 'Wydatek mógł zostać zapisany: wczytaj wydatki ponownie i sprawdź wpis.',
		},
		template: {
			subject: 'Nie udało się zapisać stałej opłaty',
			memberNotInWg:
				'Co najmniej jedna osoba z tej stałej opłaty nie należy już do tego mieszkania.',
			insertFailed: 'Sprawdź listę i spróbuj ponownie.',
			updateFailed:
				'Nie udało się zaktualizować stałej opłaty: wczytaj wydatki ponownie i ją sprawdź.',
			amountInvalid: 'Sprawdź kwotę.',
			descriptionInvalid: 'Wpisz opis.',
			intervalInvalid: 'Wybierz prawidłowy cykl.',
			dueDateInvalid: 'Sprawdź następny termin płatności.',
			changed:
				'Ta stała opłata została przed chwilą użyta lub zmieniona. Wczytaj wydatki ponownie i edytuj ją jeszcze raz.',
		},
		templateDelete: {
			subject: 'Nie udało się usunąć stałej opłaty',
			idInvalid: 'Nie udało się zidentyfikować tej stałej opłaty.',
			deleteFailed: 'Wczytaj wydatki ponownie i sprawdź, czy nadal istnieje.',
		},
		advance: {
			alreadyAdvanced:
				'Zapisano wydatek, ale stała opłata była już przesunięta na następny termin. Sprawdź, czy nie została zapisana dwa razy.',
			updateFailed:
				'Zapisano wydatek, ale nie udało się przesunąć stałej opłaty na następny termin. Wczytaj wydatki ponownie i sprawdź następny termin.',
			generic:
				'Zapisano wydatek, ale nie udało się przesunąć stałej opłaty na następny termin. Sprawdź ją później.',
		},
		split: {
			invalidShare:
				'Co najmniej jeden udział jest nieprawidłowy. Wpisz poprawną kwotę lub zostaw pole puste.',
			invalidWeight: 'Wpisz liczbę całkowitą od 1 do 9 dla co najmniej jednej osoby.',
			empty: 'Wpisz co najmniej jedną kwotę.',
			noMembers: 'Wybierz co najmniej jedną osobę z udziałem.',
		},
	},
} satisfies Catalog<typeof de>;
