import type { Catalog } from '../catalog';
import type de from '../de/offline-failure';

export default {
	noConnection: {
		title: 'Brak połączenia',
		detail: 'Zostanie wysłane, gdy wróci połączenie.',
	},
	rateLimited: {
		title: 'Chwila przerwy',
		detail: 'Było tego za dużo naraz, próba zostanie ponowiona za chwilę.',
	},
	tooLarge: {
		title: 'Za duże',
		detail: 'Zdjęcie lub tekst są za duże.',
	},
	accessMissing: {
		title: 'Brak dostępu',
		detail: 'Nie masz teraz dostępu do tego mieszkania.',
	},
	sessionExpired: {
		title: 'Wylogowano',
		detail: 'Zaloguj się, a zostanie wysłane.',
	},
	targetGone: {
		title: 'Już tego nie ma',
		detail: 'Ten wpis nie istnieje już w mieszkaniu.',
	},
	serverNotReady: {
		title: 'Teraz niedostępne',
		detail: 'ManaWG jest teraz niedostępne, próba zostanie ponowiona za chwilę.',
	},
	syncFailed: {
		title: 'Niewysłane',
		detail: 'Nie udało się, próba zostanie ponowiona później.',
	},
	rejected: {
		title: 'Nieprzyjęte',
		detail: 'Wpis w tej postaci nie został przyjęty.',
	},
	maintenance: {
		title: 'Konserwacja',
		detail: 'Trwa konserwacja ManaWG, wysłanie nastąpi po jej zakończeniu.',
	},
	memberInvalid: {
		title: 'Poza mieszkaniem',
		detail: 'Nie należysz już do tego mieszkania.',
	},
	movedOut: {
		title: 'Wyprowadzka',
		detail: 'W tym mieszkaniu masz zapisaną wyprowadzkę.',
	},
	memberInAction: {
		title: 'Czyjaś wyprowadzka',
		detail: 'Ktoś z tego wpisu nie należy już do mieszkania.',
	},
	flatLinkInvalid: {
		title: 'Link już nieważny',
		detail: 'Link do tego mieszkania jest już nieważny.',
	},
	templateMissing: {
		title: 'Stała opłata usunięta',
		detail: 'Tej stałej opłaty już nie ma.',
	},
	recurringPaused: {
		title: 'Stała opłata wstrzymana',
		detail: 'Ta stała opłata została w międzyczasie wstrzymana.',
	},
	shoppingMissing: {
		title: 'Nie ma już na liście',
		detail: 'Tego nie ma już na liście zakupów.',
	},
	templateChanged: {
		title: 'Stała opłata zmieniona',
		detail: 'Ta stała opłata została w międzyczasie zmieniona.',
	},
	shoppingChanged: {
		title: 'Pozycja zmieniona',
		detail: 'Ta pozycja na liście zakupów została w międzyczasie zmieniona.',
	},
	choreChanged: {
		title: 'Zadanie zmienione',
		detail: 'Zadanie jest już zrobione albo teraz kolej na kogoś innego.',
	},
	choreMissing: {
		title: 'Zadanie usunięte',
		detail: 'Tego zadania nie ma już w grafiku sprzątania.',
	},
	expenseChanged: {
		title: 'Wydatek zmieniony',
		detail: 'Ten wydatek został w międzyczasie zmieniony.',
	},
	expenseSettled: {
		title: 'Już rozliczone',
		detail: 'Część wydatku jest już rozliczona.',
	},
	recurringAdvanced: {
		title: 'Już dodane',
		detail: 'Ta stała opłata jest już w wydatkach.',
	},
	expenseMissing: {
		title: 'Wydatek usunięty',
		detail: 'Ten wydatek już nie istnieje.',
	},
	splitMissing: {
		title: 'Udział usunięty',
		detail: 'Ten udział już nie istnieje.',
	},
	imageInvalid: {
		title: 'Sprawdź zdjęcie',
		detail: 'Nie można przesłać tego zdjęcia.',
	},
	amountInvalid: {
		title: 'Sprawdź kwotę',
		detail: 'Kwota się nie zgadza.',
	},
	currencyInvalid: {
		title: 'Sprawdź walutę',
		detail: 'Wydatki działają tylko w euro.',
	},
	splitsInvalid: {
		title: 'Sprawdź podział',
		detail: 'Podział nie zgadza się z kwotą.',
	},
	entryInvalid: {
		title: 'Sprawdź wpis',
		detail: 'We wpisie czegoś brakuje lub coś się nie zgadza.',
	},
	kindInvalid: {
		title: 'Sprawdź kategorię',
		detail: 'Na tablicy nie ma takiej kategorii.',
	},
	sourceInvalid: {
		title: 'Sprawdź link',
		detail: 'Link we wpisie jest już nieważny.',
	},
	quantityInvalid: {
		title: 'Sprawdź ilość',
		detail: 'Opis ilości jest za długi.',
	},
	dateInvalid: {
		title: 'Sprawdź datę',
		detail: 'Data się nie zgadza.',
	},
	absenceOverlaps: {
		title: 'Nieobecność już zapisana',
		detail: 'Ta osoba ma już w tym czasie zapisaną nieobecność.',
	},
	actionInvalid: {
		title: 'Sprawdź wpis',
		detail: 'Wpis nie pasuje do nowej wersji aplikacji, dodaj go jeszcze raz.',
	},
	targetInvalid: {
		title: 'Sprawdź wpis',
		detail: 'Nie znaleziono powiązanego wpisu.',
	},
	statusInvalid: {
		title: 'Sprawdź status',
		detail: 'Nie udało się odhaczyć.',
	},
	intervalInvalid: {
		title: 'Sprawdź odstęp',
		detail: 'Odstęp między terminami się nie zgadza.',
	},
	reasonInvalid: {
		title: 'Sprawdź powód',
		detail: 'Powód jest za długi.',
	},
	choreIncomplete: {
		title: 'Może już odhaczone',
		detail: 'Zadanie może być już odhaczone, sprawdź w grafiku sprzątania.',
	},
	expenseIncomplete: {
		title: 'Może już zapisane',
		detail: 'Wydatek może być już zapisany, sprawdź w wydatkach.',
	},
	saveUnconfirmed: {
		title: 'Może już zapisane',
		detail: 'Wpis może być już zapisany, sprawdź w mieszkaniu.',
	},
	removeUnconfirmed: {
		title: 'Może już usunięte',
		detail: 'Wpis może być już usunięty, sprawdź w mieszkaniu.',
	},
	updateUnconfirmed: {
		title: 'Może już zmienione',
		detail: 'Zmiana może być już zapisana, sprawdź w mieszkaniu.',
	},
} satisfies Catalog<typeof de>;
