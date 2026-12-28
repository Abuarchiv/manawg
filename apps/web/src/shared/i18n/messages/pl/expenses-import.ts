import type { Catalog } from '../catalog';
import type de from '../de/expenses-import';

export default {
	title: 'Importuj wydatki',
	shortTitle: 'Import',
	back: 'Wróć do wydatków',
	stepOf: 'Krok {step} z 5',
	progressAria: 'Import: krok {step} z 5',
	boundary: {
		title: 'Import chwilowo się nie wczytuje',
	},
	actions: {
		back: 'Wstecz',
		next: 'Dalej',
		import:
			'Importuj {count, plural, one {{count, number, ::group-off} wydatek} few {{count, number, ::group-off} wydatki} many {{count, number, ::group-off} wydatków} other {{count, number, ::group-off} wydatku}}',
		importing: 'Importowanie…',
		toExpenses: 'Przejdź do wydatków',
		again: 'Importuj ponownie',
	},
	source: {
		heading: 'Skąd pochodzą wydatki?',
		hint: 'Wyeksportuj tam waszą grupę do pliku. Plik wybierzesz w następnym kroku.',
		splitwise: { title: 'Splitwise', hint: 'Plik CSV' },
		splid: { title: 'Splid', hint: 'Plik CSV' },
		tricount: { title: 'Tricount', hint: 'Zapisz arkusz jako CSV' },
		settleup: { title: 'Settle Up', hint: 'Plik CSV' },
		screenshot: { title: 'Zdjęcie lub zrzut ekranu', hint: 'Paragon lub lista' },
	},
	input: {
		headingImage: 'Który obraz?',
		headingFile: 'Plik z: {source}',
		screenshot: {
			ariaLabel: 'Wybierz zrzut ekranu',
			fallback: 'Wybierz obraz',
			hint: 'Zdjęcie lub zrzut ekranu do 10 MB, tylko kwoty w euro',
			change: 'Wybierz inny obraz',
			running: 'Trwa odczytywanie obrazu. Może to potrwać do 30 sekund.',
			summary: 'Sprawdź lub popraw wynik',
			label: 'Rozpoznane dane',
			placeholder: 'Tutaj sprawdź i popraw wynik',
		},
		csv: {
			ariaLabel: 'Wybierz plik CSV',
			fallback: 'Wybierz plik',
			hint: 'Plik eksportu do 5 MB',
			change: 'Wybierz inny plik',
			summary: 'Lub wklej zawartość',
			label: 'Zawartość eksportu',
			placeholder: 'Wklej tutaj zawartość swojego eksportu',
		},
		errors: {
			imageTooLarge: 'Obraz jest za duży (maks. 10 MB).',
			csvTooLarge: 'Plik CSV jest za duży (maks. 5 MB).',
			fileUnreadable: 'Nie udało się odczytać pliku. Wybierz go ponownie.',
			ocrNeedsReload:
				'Nie udało się wczytać rozpoznawania tekstu. Sprawdź połączenie z internetem i odśwież stronę przed kolejną próbą.',
			ocrInit:
				'Nie udało się uruchomić rozpoznawania tekstu. Sprawdź połączenie z internetem i spróbuj ponownie.',
			ocrFailed: 'Rozpoznawanie tekstu nie powiodło się. Spróbuj z wyraźniejszym obrazem.',
		},
	},
	mapping: {
		heading: 'Kto jest kim?',
		open: 'Przypisz imiona, których jeszcze brakuje.',
		fuzzy: 'Niektóre imiona dopasowano tylko według podobieństwa. Sprawdź je.',
		allRecognised: 'Wszystkie imiona rozpoznano automatycznie. Sprawdź je.',
		noNames: 'Nie znaleziono imion.',
		suggestion: 'Propozycja, sprawdź',
		selectAria: 'Wybierz osobę z mieszkania dla: {name}',
		unassigned: 'Przypisz',
		skip: 'Pomiń',
		skipHint:
			'Wydatki z udziałem osoby {name} nie zostaną zaimportowane, na przykład po wyprowadzce.',
		required: 'Wybierz osobę z mieszkania.',
		shared: 'Przypisanie już istnieje: {other} → {member}. Oba udziały trafią do: {member}.',
	},
	preview: {
		heading: 'Wszystko się zgadza?',
		selected: 'Wydatki: {count} z {total}',
		hint: 'Sprawdź kwoty i udziały. Odznacz wpisy, których nie chcesz.',
		skipDuplicates: 'Pomiń duplikaty',
		skipDuplicatesHint: 'Ta sama data, opis, kwota i osoba płacąca.',
		listAria: 'Podgląd importu',
		entryAria: 'Wpis do importu {number}',
		paidBy: 'płaci {name}',
		splitAria: 'Podział',
		each: 'po {amount}',
		rejectedTitle:
			'{count, plural, one {{count, number, ::group-off} wiersz jest nieczytelny} few {{count, number, ::group-off} wiersze są nieczytelne} many {{count, number, ::group-off} wierszy jest nieczytelnych} other {{count, number, ::group-off} wiersza jest nieczytelne}}',
		rejectedDetails: 'Pokaż szczegóły',
		rejectedRow: 'Wiersz {line}: {description} ({reason})',
	},
	result: {
		heading:
			'{count, plural, =0 {Nic nie zaimportowano} one {Zaimportowano {count, number, ::group-off} wydatek} few {Zaimportowano {count, number, ::group-off} wydatki} many {Zaimportowano {count, number, ::group-off} wydatków} other {Zaimportowano {count, number, ::group-off} wydatku}}',
		skipped:
			'Pominięto {count, plural, one {{count, number, ::group-off} wpis} few {{count, number, ::group-off} wpisy} many {{count, number, ::group-off} wpisów} other {{count, number, ::group-off} wpisu}}',
		warningFailed:
			'Import został zapisany, ale powiadomienie nie dotarło do wszystkich w mieszkaniu.',
		warningUnknown:
			'Import został zapisany, ale nie udało się potwierdzić dostarczenia powiadomienia.',
		rejectedTitle: 'Niezaimportowane wpisy',
		rejectedEntry: 'Wpis {number}',
	},
	leave: {
		title: 'Odrzucić dane importu?',
		description:
			'Wprowadzone dotąd dane i przypisania przepadną. Żadne nowe wydatki nie zostaną zaimportowane.',
		keep: 'Edytuj dalej',
		discard: 'Odrzuć',
	},
	history: {
		title: 'Wcześniejsze importy',
		loadFailed: 'Nie udało się wczytać wcześniejszych importów.',
		splitwise: 'Splitwise',
		splid: 'Splid',
		tricount: 'Tricount',
		settleup: 'Settle Up',
		screenshot: 'Zrzut ekranu',
		other: 'Import',
		description: '{source} z {date}',
		entry:
			'{count, plural, one {{count, number, ::group-off} wydatek} few {{count, number, ::group-off} wydatki} many {{count, number, ::group-off} wydatków} other {{count, number, ::group-off} wydatku}}, {date}',
		by: 'autor: {author}',
	},
	undo: {
		button: 'Cofnij import',
		title: 'Cofnąć import?',
		body: 'Wszystkie wydatki z tego importu zostaną usunięte.',
		confirm: 'Usuń',
		actionsAria: 'Więcej działań: import {description}',
		cancel: 'Anuluj',
		doneTitle: 'Cofnięto import',
		removed:
			'{count, plural, one {Usunięto {count, number, ::group-off} wydatek} few {Usunięto {count, number, ::group-off} wydatki} many {Usunięto {count, number, ::group-off} wydatków} other {Usunięto {count, number, ::group-off} wydatku}}',
		doneUnknown: 'Cofnięto import.',
		done: 'Cofnięto import: usunięto {count, plural, one {{count, number, ::group-off} wydatek} few {{count, number, ::group-off} wydatki} many {{count, number, ::group-off} wydatków} other {{count, number, ::group-off} wydatku}}.',
		errors: {
			settled:
				'Niektóre udziały z tego importu są już zapłacone. Jeśli wydatki są błędne, usuń je pojedynczo.',
			notOwner: 'Ten import może cofnąć tylko osoba, która go wykonała, lub admin.',
			notFound: 'Ten import już nie istnieje.',
			fallback: 'Nie udało się cofnąć importu.',
		},
	},
	errors: {
		failedPreview: 'Podgląd nie powiódł się',
		failedImport: 'Import nie powiódł się',
		keyUnavailable: 'Nie udało się bezpiecznie wysłać importu. Spróbuj ponownie.',
		rateLimited: 'Za dużo prób importu. Poczekaj chwilę i spróbuj ponownie.',
		retryLater: 'Nie udało się teraz przetworzyć importu. Spróbuj ponownie za chwilę.',
		sessionExpired: 'Otwórz mieszkanie ponownie, aby wczytać swoje członkostwo.',
		wgUnavailable: 'Nie znaleziono mieszkania. Otwórz ponownie aktualny link do mieszkania.',
		invalidShareCode: 'Link do mieszkania jest nieprawidłowy. Otwórz mieszkanie ponownie.',
		authInvalidated: 'Brakuje twojego członkostwa w mieszkaniu. Dołącz do niego ponownie.',
		memberDeactivated: 'Twoje członkostwo jest już nieaktywne. Dołącz ponownie do mieszkania.',
		memberNotInWg:
			'Co najmniej jedno przypisanie nie należy już do tego mieszkania. Sprawdź przypisania.',
		mappingIncomplete: 'Przypisz każde imię do osoby z mieszkania.',
		payloadChanged: 'Dane zmieniły się po utworzeniu podglądu. Utwórz podgląd ponownie.',
		payloadTooLarge: 'Plik jest za duży. Wybierz mniejszy plik (CSV do 5 MB, obraz do 10 MB).',
		tooManyRows: 'Plik ma za dużo wierszy (maks. 2000). Podziel eksport na kilka plików.',
		emptyPayload: 'Nie znaleziono wydatków. Sprawdź zawartość i spróbuj ponownie.',
		noneFromSource: 'W tym pliku nie ma wydatków z: {source}.',
		rowsUnreadable:
			'Nie udało się odczytać żadnego wiersza. Sprawdź w pliku datę, kwotę i osobę płacącą.',
		invalidSkipIndexes: 'Wybór jest nieaktualny. Otwórz podgląd ponownie.',
		previewHashRequired: 'Brakuje podglądu. Utwórz go ponownie.',
		invalidBody: 'Nie udało się odczytać danych importu. Sprawdź eksport i spróbuj ponownie.',
		payerUnmapped: 'Nie udało się przypisać osoby płacącej. Sprawdź przypisania.',
		noValidSplits: 'Nie znaleziono prawidłowego podziału. Sprawdź udziały.',
		splitSumMismatch: 'Udziały nie dają całej kwoty. Sprawdź plik.',
		paidByMustIncludeCaller:
			'Możesz importować tylko wydatki, które płacisz lub w których masz udział. Pełną historię mieszkania importuje admin.',
		insertFailed: 'Nie udało się zapisać tego wpisu. Spróbuj ponownie.',
		importInsertFailed: 'Nie udało się teraz zapisać importu. Spróbuj ponownie za chwilę.',
		fallback: 'Nie udało się dokończyć importu. Spróbuj ponownie.',
	},
	recovery: {
		mapping: 'Sprawdź przypisania',
		preview: 'Otwórz podgląd',
		input: 'Popraw dane',
		retry: 'Spróbuj ponownie',
	},
	rejected: {
		dateInvalid: 'Nieczytelna data',
		amountInvalid: 'Nieczytelna kwota',
		noParticipants: 'Brak osób z udziałem',
		payerMissing: 'Brak osoby płacącej',
		multiplePayers: 'Kilka osób płacących, dodaj ręcznie',
		incomeUnsupported: 'Przychód, dodaj ręcznie',
		currencyUnsupported: 'Obca waluta, importowane są tylko kwoty w EUR',
		fallback: 'Nie można zaimportować wiersza',
	},
	warnings: {
		quoted: '„{name}”',
		list: '{head}, {tail}',
		unknownColumns:
			'{count, plural, one {Nierozpoznana i pominięta kolumna: {columns}.} few {Nierozpoznane i pominięte kolumny: {columns}.} many {Nierozpoznane i pominięte kolumny: {columns}.} other {Nierozpoznane i pominięte kolumny: {columns}.}}',
		splitsDrift: 'Podział nieznacznie różnił się od sumy i został automatycznie wyrównany.',
		splitsDiscarded:
			'Własny podział za bardzo różnił się od sumy i został odrzucony. Kwota jest dzielona po równo.',
		paymentRow: 'To zwrot, a nie wydatek. Pomiń ten wiersz, jeśli nie ma trafić do rozliczeń.',
		ocr: 'Odczytano z obrazu: sprawdź datę, kwotę i osobę płacącą. Wydatek jest przypisany tylko do osoby płacącej, więc nie powstaje dług.',
		fallback: 'Sprawdź ten wiersz.',
	},
} satisfies Catalog<typeof de>;
